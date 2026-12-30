"""
Cybersecurity & Telemetry Anomaly Detection APIs.

Persists timestamped security alerts in PostgreSQL (`security_alerts`) and clearly
distinguishes synthetic test cases from real labelled cybersecurity datasets.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database import get_db
from app.ml.anomaly_detector import (
    analyze_telemetry,
    get_isolation_forest_status,
    train_isolation_forest_baseline,
)
from app.models.battery import BatteryReading
from app.models.cybersecurity import SecurityAlert
from app.schemas.cybersecurity import (
    AlertsSummaryResponse,
    SecurityAlertResponse,
    TelemetryAnalyzeRequest,
)

router = APIRouter(
    prefix="/api/cybersecurity",
    tags=["Cybersecurity Monitoring"],
    dependencies=[Depends(get_current_user)],
)


def _serialize_alert(a: SecurityAlert) -> SecurityAlertResponse:
    try:
        snapshot = json.loads(a.telemetry_snapshot) if a.telemetry_snapshot else {}
    except json.JSONDecodeError:
        snapshot = {}
    return SecurityAlertResponse(
        id=a.id,
        alert_code=a.alert_code,
        vehicle_id=a.vehicle_id,
        detected_at=a.detected_at,
        event_type=a.event_type,
        source=a.source,
        severity=a.severity,
        is_anomaly=a.is_anomaly,
        anomaly_score=a.anomaly_score,
        risk_score=a.risk_score,
        detection_method=a.detection_method,
        details=a.details,
        recommendation=a.recommendation,
        is_synthetic_test=a.is_synthetic_test,
        telemetry_snapshot=snapshot,
    )


@router.post(
    "/analyze",
    summary="Analyze EV battery/telemetry payload for anomalies and persist alert in PostgreSQL",
)
def analyze_and_log(
    payload: TelemetryAnalyzeRequest,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    # Compute deltas against latest persisted reading only when not explicitly supplied
    d_v = payload.delta_voltage_v
    d_i = payload.delta_current_a
    d_t = payload.delta_temp_c
    d_s = payload.delta_soc_pct

    if d_v is None and d_i is None and d_t is None and d_s is None and not payload.is_synthetic_test:
        try:
            prev = (
                db.query(BatteryReading)
                .filter(BatteryReading.vehicle_id == payload.vehicle_id)
                .order_by(desc(BatteryReading.recorded_at), desc(BatteryReading.id))
                .first()
            )
            if prev:
                d_v = payload.voltage_v - prev.voltage_v
                d_i = payload.current_a - prev.current_a
                d_t = payload.temperature_c - prev.temperature_c
                if payload.soc_pct is not None and prev.soc_pct is not None:
                    d_s = payload.soc_pct - prev.soc_pct
        except SQLAlchemyError:
            pass

    analysis = analyze_telemetry(
        voltage_v=payload.voltage_v,
        current_a=payload.current_a,
        temperature_c=payload.temperature_c,
        soc_pct=payload.soc_pct,
        delta_voltage_v=d_v,
        delta_current_a=d_i,
        delta_temp_c=d_t,
        delta_soc_pct=d_s,
        packet_interval_ms=payload.packet_interval_ms,
    )

    snapshot = {
        "voltage_v": payload.voltage_v,
        "current_a": payload.current_a,
        "temperature_c": payload.temperature_c,
        "soc_pct": payload.soc_pct,
        "delta_voltage_v": d_v,
        "delta_current_a": d_i,
        "delta_temp_c": d_t,
        "delta_soc_pct": d_s,
        "packet_interval_ms": payload.packet_interval_ms,
    }

    now = datetime.now(timezone.utc)
    alert = SecurityAlert(
        alert_code="SEC-PENDING",
        vehicle_id=payload.vehicle_id,
        detected_at=now,
        event_type=analysis["event_type"],
        source=payload.source,
        severity=analysis["severity"],
        is_anomaly=analysis["is_anomaly"],
        anomaly_score=analysis["anomaly_score"],
        risk_score=analysis["risk_score"],
        detection_method=analysis["detection_method"],
        details=analysis["details"],
        recommendation=analysis["recommendation"],
        is_synthetic_test=payload.is_synthetic_test,
        telemetry_snapshot=json.dumps(snapshot),
    )

    try:
        db.add(alert)
        db.flush()
        alert.alert_code = f"SEC-{1000 + alert.id}"
        db.commit()
        db.refresh(alert)
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    return {
        "alert": _serialize_alert(alert).model_dump(),
        "analysis": analysis,
    }


@router.get(
    "/alerts",
    response_model=AlertsSummaryResponse,
    summary="Retrieve persisted security alert history and detection statistics",
)
def list_security_alerts(
    severity: str = Query(default="all", pattern="^(all|normal|warning|critical)$"),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> AlertsSummaryResponse:
    try:
        all_rows = db.query(SecurityAlert).all()
        query = db.query(SecurityAlert)
        if severity != "all":
            query = query.filter(SecurityAlert.severity == severity)
        filtered_rows = (
            query.order_by(desc(SecurityAlert.detected_at), desc(SecurityAlert.id))
            .limit(limit)
            .all()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    normal_cnt = sum(1 for r in all_rows if r.severity == "normal")
    warn_cnt = sum(1 for r in all_rows if r.severity == "warning")
    crit_cnt = sum(1 for r in all_rows if r.severity == "critical")
    synth_cnt = sum(1 for r in all_rows if r.is_synthetic_test)

    # Transparent posture heuristic based on recent alerts
    penalty = min(65, crit_cnt * 18 + warn_cnt * 6)
    posture_score = max(35, 100 - penalty)
    overall_status = (
        "Alert — Critical Flag(s)"
        if crit_cnt > 0
        else "Monitoring — Warning(s)"
        if warn_cnt > 0
        else "Protected (No Anomalies)"
    )

    return AlertsSummaryResponse(
        total_analyzed=len(all_rows),
        normal_count=normal_cnt,
        warning_count=warn_cnt,
        critical_count=crit_cnt,
        synthetic_test_count=synth_cnt,
        posture_score=posture_score,
        overall_status=overall_status,
        isolation_forest=get_isolation_forest_status(),
        alerts=[_serialize_alert(r) for r in filtered_rows],
        limitation_notice=(
            "No real labelled EV cyberattack dataset is loaded; no detection accuracy/F1 is claimed. "
            "Telemetry anomaly detection does not prove detection of every real cyberattack."
        ),
    )


@router.post(
    "/train-baseline",
    summary="Train unsupervised Isolation Forest baseline on stored battery_readings",
)
def train_baseline(db: Session = Depends(get_db)) -> dict[str, Any]:
    try:
        readings = db.query(BatteryReading).all()
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    rows = [
        {
            "voltage_v": r.voltage_v,
            "current_a": r.current_a,
            "temperature_c": r.temperature_c,
            "soc_pct": r.soc_pct,
        }
        for r in readings
    ]
    try:
        return train_isolation_forest_baseline(rows)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
