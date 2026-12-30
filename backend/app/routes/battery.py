"""
Battery Monitoring Telemetry & History APIs.

Provides validated PostgreSQL persistence for timestamped battery readings,
history retrieval with server-computed health indicators, optional integration
with trained SOC/SOH ML artifacts (when present), and a clearly labelled
Simulated Replay generator for live-style demonstrations.

Never claims actual live EV vehicle connectivity.
"""

from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database import get_db
from app.ml.inference import ModelNotTrainedError, get_all_model_statuses, run_task_prediction
from app.models.battery import BatteryReading
from app.schemas.battery import (
    BatteryHistoryResponse,
    BatteryHistorySummary,
    BatteryReadingCreate,
    BatteryReadingResponse,
)

PROJECT_ROOT = Path(__file__).resolve().parents[3]
PROCESSED_DIR = PROJECT_ROOT / "datasets" / "processed"

router = APIRouter(
    prefix="/api/battery",
    tags=["Battery Monitoring"],
    dependencies=[Depends(get_current_user)],
)

RANGE_DELTAS: dict[str, timedelta | None] = {
    "1h": timedelta(hours=1),
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
    "all": None,
}


def _derive_charging_status(current_a: float) -> str:
    if current_a > 0.5:
        return "charging"
    if current_a < -0.5:
        return "discharging"
    return "idle"


def _derive_health_indicator(
    temperature_c: float,
    voltage_v: float,
    soh_pct: float | None,
) -> str:
    if temperature_c >= 45.0 or (soh_pct is not None and soh_pct < 75.0) or voltage_v < 250.0:
        return "critical"
    if temperature_c >= 36.0 or temperature_c < 5.0 or (soh_pct is not None and soh_pct < 85.0):
        return "warning"
    return "optimal"


def _try_ml_predictions(voltage_v: float, current_a: float, temperature_c: float) -> tuple[float | None, float | None]:
    """Invoke trained SOC/SOH pipelines only when artifacts actually exist. Never invents values."""
    features = {
        "voltage": voltage_v,
        "voltage_v": voltage_v,
        "voltage_measured": voltage_v,
        "current": current_a,
        "current_a": current_a,
        "current_measured": current_a,
        "temperature": temperature_c,
        "temperature_c": temperature_c,
        "temperature_measured": temperature_c,
    }
    pred_soc: float | None = None
    pred_soh: float | None = None

    for task_name in ("soc", "soh"):
        try:
            res = run_task_prediction(task_name, features)
            if task_name == "soc":
                pred_soc = float(res["prediction"])
            else:
                pred_soh = float(res["prediction"])
        except (ModelNotTrainedError, ValueError):
            continue

    return pred_soc, pred_soh


def _build_summary(readings: list[BatteryReading]) -> BatteryHistorySummary:
    if not readings:
        return BatteryHistorySummary(
            total_records=0,
            avg_voltage_v=None,
            avg_current_a=None,
            avg_temperature_c=None,
            min_temperature_c=None,
            max_temperature_c=None,
            avg_soc_pct=None,
            avg_soh_pct=None,
            charging_records=0,
            discharging_records=0,
            idle_records=0,
        )

    voltages = [r.voltage_v for r in readings]
    currents = [r.current_a for r in readings]
    temps = [r.temperature_c for r in readings]
    socs = [r.soc_pct for r in readings if r.soc_pct is not None]
    sohs = [r.soh_pct for r in readings if r.soh_pct is not None]

    return BatteryHistorySummary(
        total_records=len(readings),
        avg_voltage_v=round(sum(voltages) / len(voltages), 2),
        avg_current_a=round(sum(currents) / len(currents), 2),
        avg_temperature_c=round(sum(temps) / len(temps), 2),
        min_temperature_c=round(min(temps), 2),
        max_temperature_c=round(max(temps), 2),
        avg_soc_pct=round(sum(socs) / len(socs), 2) if socs else None,
        avg_soh_pct=round(sum(sohs) / len(sohs), 2) if sohs else None,
        charging_records=sum(1 for r in readings if r.charging_status == "charging"),
        discharging_records=sum(1 for r in readings if r.charging_status == "discharging"),
        idle_records=sum(1 for r in readings if r.charging_status == "idle"),
    )


def _persist_reading(db: Session, payload: BatteryReadingCreate) -> BatteryReading:
    recorded_at = payload.recorded_at or datetime.now(timezone.utc)
    if recorded_at.tzinfo is None:
        recorded_at = recorded_at.replace(tzinfo=timezone.utc)

    power_kw = round((payload.voltage_v * payload.current_a) / 1000.0, 2)
    charging_status = _derive_charging_status(payload.current_a)
    health_indicator = _derive_health_indicator(
        payload.temperature_c,
        payload.voltage_v,
        payload.soh_pct,
    )
    pred_soc, pred_soh = _try_ml_predictions(payload.voltage_v, payload.current_a, payload.temperature_c)

    record = BatteryReading(
        vehicle_id=payload.vehicle_id.strip(),
        recorded_at=recorded_at,
        voltage_v=round(payload.voltage_v, 2),
        current_a=round(payload.current_a, 2),
        temperature_c=round(payload.temperature_c, 2),
        soc_pct=round(payload.soc_pct, 2) if payload.soc_pct is not None else None,
        soh_pct=round(payload.soh_pct, 2) if payload.soh_pct is not None else None,
        power_kw=power_kw,
        charging_status=charging_status,
        health_indicator=health_indicator,
        predicted_soc_pct=pred_soc,
        predicted_soh_pct=pred_soh,
        data_source=payload.data_source,
    )

    try:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc


@router.post(
    "/readings",
    response_model=BatteryReadingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest and validate a timestamped battery reading into PostgreSQL",
)
def ingest_battery_reading(
    payload: BatteryReadingCreate,
    db: Session = Depends(get_db),
) -> BatteryReadingResponse:
    record = _persist_reading(db, payload)
    return BatteryReadingResponse.model_validate(record)


@router.get(
    "/readings/latest",
    summary="Retrieve the latest persisted battery reading from PostgreSQL",
)
def get_latest_reading(
    vehicle_id: str = Query(default="EV-DEMO-78KWH-01", max_length=64),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    try:
        record = (
            db.query(BatteryReading)
            .filter(BatteryReading.vehicle_id == vehicle_id)
            .order_by(desc(BatteryReading.recorded_at), desc(BatteryReading.id))
            .first()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    return {
        "vehicle_id": vehicle_id,
        "has_data": record is not None,
        "reading": BatteryReadingResponse.model_validate(record).model_dump() if record else None,
        "disclaimer": "Stored PostgreSQL records only — not actual live EV vehicle connectivity.",
    }


@router.get(
    "/history",
    response_model=BatteryHistoryResponse,
    summary="Retrieve battery performance history and health summary from PostgreSQL",
)
def get_battery_history(
    vehicle_id: str = Query(default="EV-DEMO-78KWH-01", max_length=64),
    time_range: str = Query(default="24h", alias="range", pattern="^(1h|24h|7d|30d|all)$"),
    limit: int = Query(default=120, ge=1, le=500),
    db: Session = Depends(get_db),
) -> BatteryHistoryResponse:
    delta = RANGE_DELTAS.get(time_range)

    try:
        query = db.query(BatteryReading).filter(BatteryReading.vehicle_id == vehicle_id)
        if delta is not None:
            since = datetime.now(timezone.utc) - delta
            query = query.filter(BatteryReading.recorded_at >= since)
        rows = (
            query.order_by(desc(BatteryReading.recorded_at), desc(BatteryReading.id))
            .limit(limit)
            .all()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    # Return chronologically ascending for chart readability
    chronological = list(reversed(rows))
    latest = rows[0] if rows else None
    sources = sorted({r.data_source for r in rows})
    ml_all = get_all_model_statuses()

    return BatteryHistoryResponse(
        vehicle_id=vehicle_id,
        range=time_range,
        has_data=len(rows) > 0,
        latest=BatteryReadingResponse.model_validate(latest) if latest else None,
        readings=[BatteryReadingResponse.model_validate(r) for r in chronological],
        summary=_build_summary(chronological),
        data_sources_present=sources,
        ml_models={
            "trained_count": ml_all["trained_count"],
            "soc_status": ml_all["models"]["soc"]["status"],
            "soh_status": ml_all["models"]["soh"]["status"],
        },
        disclaimer=(
            "Historical / Simulated Replay records stored in PostgreSQL. "
            "Not connected to an actual live vehicle."
        ),
    )


def _try_historical_row(step_index: int) -> dict[str, float] | None:
    """If a real cleaned CSV exists in datasets/processed/, replay a row from it."""
    if not PROCESSED_DIR.exists():
        return None
    candidates = sorted(PROCESSED_DIR.glob("*_clean.csv"))
    for path in candidates:
        try:
            df = pd.read_csv(path, nrows=500)
            if len(df) == 0:
                continue
            row = df.iloc[step_index % len(df)]
            cols = {c.lower(): c for c in df.columns}
            voltage = next((float(row[cols[k]]) for k in ("voltage_v", "voltage", "voltage_measured") if k in cols and pd.notna(row[cols[k]])), None)
            if voltage is None:
                continue
            current = next((float(row[cols[k]]) for k in ("current_a", "current", "current_measured") if k in cols and pd.notna(row[cols[k]])), 0.0)
            temp = next((float(row[cols[k]]) for k in ("battery_temp_c", "temperature_c", "temperature", "temperature_measured") if k in cols and pd.notna(row[cols[k]])), 28.0)
            soc = next((float(row[cols[k]]) for k in ("soc_pct", "soc") if k in cols and pd.notna(row[cols[k]])), None)
            soh = next((float(row[cols[k]]) for k in ("soh_pct", "soh") if k in cols and pd.notna(row[cols[k]])), None)
            return {
                "voltage_v": max(0.0, min(1200.0, voltage)),
                "current_a": max(-500.0, min(500.0, current)),
                "temperature_c": max(-40.0, min(100.0, temp)),
                "soc_pct": max(0.0, min(100.0, soc)) if soc is not None else None,
                "soh_pct": max(0.0, min(120.0, soh)) if soh is not None else None,
            }
        except Exception:
            continue
    return None


@router.post(
    "/replay/step",
    response_model=BatteryReadingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Advance one clearly labelled Historical/Simulated Replay reading and persist to PostgreSQL",
)
def replay_step(
    vehicle_id: str = Query(default="EV-DEMO-78KWH-01", max_length=64),
    step_index: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> BatteryReadingResponse:
    """
    Prefer replaying real historical processed dataset rows when available.
    Otherwise emit a clearly labelled deterministic `simulated_replay` point.
    Never claims actual live vehicle connectivity.
    """
    hist = _try_historical_row(step_index)
    if hist is not None:
        payload = BatteryReadingCreate(
            vehicle_id=vehicle_id,
            recorded_at=datetime.now(timezone.utc),
            data_source="historical_replay",
            **hist,
        )
    else:
        phase = step_index * 0.42
        soc = 58.0 + 26.0 * (0.5 + 0.5 * math.sin(phase * 0.45))
        current = 95.0 * math.sin(phase)
        voltage = 368.0 + soc * 0.34 + current * 0.04
        temp = 27.5 + abs(current) * 0.075 + 2.2 * math.sin(phase * 0.3)
        soh = max(88.0, 93.4 - (step_index * 0.004))
        payload = BatteryReadingCreate(
            vehicle_id=vehicle_id,
            recorded_at=datetime.now(timezone.utc),
            voltage_v=round(voltage, 2),
            current_a=round(current, 2),
            temperature_c=round(temp, 2),
            soc_pct=round(soc, 2),
            soh_pct=round(soh, 2),
            data_source="simulated_replay",
        )

    record = _persist_reading(db, payload)
    return BatteryReadingResponse.model_validate(record)
