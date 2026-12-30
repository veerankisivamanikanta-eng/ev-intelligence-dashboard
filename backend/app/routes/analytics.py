"""
Analytics & Reporting APIs computed strictly from actual PostgreSQL records
and real saved ML model evaluation metadata.

Never fabricates telemetry, alerts, RUL curves, or model accuracy metrics.
"""

from __future__ import annotations

import csv
import io
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import desc
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database import get_db
from app.ml.inference import get_all_model_statuses
from app.models.battery import BatteryReading
from app.models.cybersecurity import SecurityAlert

router = APIRouter(
    prefix="/api/analytics",
    tags=["Analytics & Reports"],
    dependencies=[Depends(get_current_user)],
)

RANGE_DELTAS: dict[str, timedelta | None] = {
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
    "90d": timedelta(days=90),
    "all": None,
}


def _avg(values: list[float]) -> float | None:
    return round(sum(values) / len(values), 2) if values else None


def _compute_analytics_payload(
    db: Session,
    time_range: str,
    vehicle_id: str,
) -> dict[str, Any]:
    delta = RANGE_DELTAS.get(time_range)
    since = (datetime.now(timezone.utc) - delta) if delta is not None else None

    try:
        # Discover all distinct vehicle_ids for filter dropdown
        b_vehicles = [r[0] for r in db.query(BatteryReading.vehicle_id).distinct().all()]
        s_vehicles = [r[0] for r in db.query(SecurityAlert.vehicle_id).distinct().all()]
        available_vehicles = sorted(set(b_vehicles) | set(s_vehicles))

        b_query = db.query(BatteryReading)
        s_query = db.query(SecurityAlert)

        if since is not None:
            b_query = b_query.filter(BatteryReading.recorded_at >= since)
            s_query = s_query.filter(SecurityAlert.detected_at >= since)

        if vehicle_id and vehicle_id != "all":
            b_query = b_query.filter(BatteryReading.vehicle_id == vehicle_id)
            s_query = s_query.filter(SecurityAlert.vehicle_id == vehicle_id)

        battery_rows = b_query.order_by(BatteryReading.recorded_at.asc(), BatteryReading.id.asc()).all()
        alert_rows = s_query.order_by(desc(SecurityAlert.detected_at), desc(SecurityAlert.id)).all()
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    # --- Battery & Charging Analytics ---
    socs = [r.soc_pct for r in battery_rows if r.soc_pct is not None]
    sohs = [r.soh_pct for r in battery_rows if r.soh_pct is not None]
    voltages = [r.voltage_v for r in battery_rows]
    currents = [r.current_a for r in battery_rows]
    temps = [r.temperature_c for r in battery_rows]

    charging_rows = [r for r in battery_rows if r.charging_status == "charging"]
    discharging_rows = [r for r in battery_rows if r.charging_status == "discharging"]
    idle_rows = [r for r in battery_rows if r.charging_status == "idle"]

    # Approximate charging energy only across consecutive charging samples with valid positive dt (<= 2h)
    est_charging_kwh = 0.0
    for prev, curr in zip(battery_rows, battery_rows[1:]):
        if prev.charging_status == "charging" and prev.power_kw > 0:
            dt_hours = (curr.recorded_at - prev.recorded_at).total_seconds() / 3600.0
            if 0 < dt_hours <= 2.0:
                est_charging_kwh += prev.power_kw * dt_hours

    thermal_buckets = {
        "<15°C": 0,
        "15–25°C": 0,
        "25–35°C": 0,
        "35–40°C": 0,
        ">40°C": 0,
    }
    for t in temps:
        if t < 15.0:
            thermal_buckets["<15°C"] += 1
        elif t < 25.0:
            thermal_buckets["15–25°C"] += 1
        elif t < 35.0:
            thermal_buckets["25–35°C"] += 1
        elif t <= 40.0:
            thermal_buckets["35–40°C"] += 1
        else:
            thermal_buckets[">40°C"] += 1

    # Bucketed trends (by date if > 1 day spans, else hour:minute)
    span_hours = 0.0
    if len(battery_rows) >= 2:
        span_hours = (battery_rows[-1].recorded_at - battery_rows[0].recorded_at).total_seconds() / 3600.0

    grouped_battery: dict[str, list[BatteryReading]] = defaultdict(list)
    for r in battery_rows:
        bucket = r.recorded_at.strftime("%b %d") if span_hours > 24 else r.recorded_at.strftime("%H:%M")
        grouped_battery[bucket].append(r)

    trends = [
        {
            "label": label,
            "avg_soc": _avg([x.soc_pct for x in items if x.soc_pct is not None]),
            "avg_soh": _avg([x.soh_pct for x in items if x.soh_pct is not None]),
            "avg_temp_c": _avg([x.temperature_c for x in items]),
            "avg_voltage_v": _avg([x.voltage_v for x in items]),
            "avg_power_kw": _avg([x.power_kw for x in items]),
            "records": len(items),
        }
        for label, items in grouped_battery.items()
    ]

    # --- Cybersecurity Alert Analytics ---
    normal_alerts = sum(1 for a in alert_rows if a.severity == "normal")
    warning_alerts = sum(1 for a in alert_rows if a.severity == "warning")
    critical_alerts = sum(1 for a in alert_rows if a.severity == "critical")
    synthetic_alerts = sum(1 for a in alert_rows if a.is_synthetic_test)
    flagged = warning_alerts + critical_alerts
    anomaly_rate = round((flagged / len(alert_rows)) * 100.0, 2) if alert_rows else None

    grouped_alerts: dict[str, dict[str, int]] = defaultdict(
        lambda: {"normal": 0, "warning": 0, "critical": 0}
    )
    for a in sorted(alert_rows, key=lambda x: x.detected_at):
        b = a.detected_at.strftime("%b %d")
        if a.severity in grouped_alerts[b]:
            grouped_alerts[b][a.severity] += 1

    cyber_series = [
        {"label": label, **counts} for label, counts in grouped_alerts.items()
    ]

    cat_counts: dict[str, int] = defaultdict(int)
    for a in alert_rows:
        cat_counts[a.event_type] += 1

    # --- Model Performance Comparison ---
    ml_status = get_all_model_statuses()
    model_comparison = [
        {
            "task": k,
            "display_name": v.get("display_name", k.upper()),
            "status": v.get("status", "not_trained"),
            "model_name": v.get("model_name"),
            "dataset_id": v.get("dataset_id"),
            "cv_strategy": v.get("cv_strategy"),
            "mae": v.get("test_metrics", {}).get("mae") if v.get("test_metrics") else None,
            "rmse": v.get("test_metrics", {}).get("rmse") if v.get("test_metrics") else None,
            "r2": v.get("test_metrics", {}).get("r2") if v.get("test_metrics") else None,
            "trained_at": v.get("trained_at"),
        }
        for k, v in ml_status["models"].items()
    ]

    sources_present = sorted({r.data_source for r in battery_rows})

    breakdown_rows = [
        {
            "timestamp": r.recorded_at.isoformat(),
            "vehicle_id": r.vehicle_id,
            "voltage_v": r.voltage_v,
            "current_a": r.current_a,
            "temperature_c": r.temperature_c,
            "soc_pct": r.soc_pct,
            "soh_pct": r.soh_pct,
            "power_kw": r.power_kw,
            "charging_status": r.charging_status,
            "health_indicator": r.health_indicator,
            "data_source": r.data_source,
        }
        for r in battery_rows[-100:]
    ]

    return {
        "range": time_range,
        "vehicle_id": vehicle_id,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "available_vehicles": available_vehicles,
        "has_battery_data": len(battery_rows) > 0,
        "has_security_data": len(alert_rows) > 0,
        "has_trained_models": ml_status["trained_count"] > 0,
        "data_sources_present": sources_present,
        "battery_summary": {
            "total_records": len(battery_rows),
            "avg_soc_pct": _avg(socs),
            "avg_soh_pct": _avg(sohs),
            "avg_voltage_v": _avg(voltages),
            "avg_current_a": _avg(currents),
            "avg_temperature_c": _avg(temps),
            "min_temperature_c": round(min(temps), 2) if temps else None,
            "max_temperature_c": round(max(temps), 2) if temps else None,
            "charging_records": len(charging_rows),
            "discharging_records": len(discharging_rows),
            "idle_records": len(idle_rows),
            "estimated_charging_kwh": round(est_charging_kwh, 3),
        },
        "trends": trends,
        "thermal_zones": [{"zone": k, "count": v} for k, v in thermal_buckets.items()],
        "charging_breakdown": [
            {
                "mode": "Charging",
                "count": len(charging_rows),
                "avg_power_kw": _avg([r.power_kw for r in charging_rows]) or 0.0,
            },
            {
                "mode": "Discharging",
                "count": len(discharging_rows),
                "avg_power_kw": _avg([abs(r.power_kw) for r in discharging_rows]) or 0.0,
            },
            {
                "mode": "Idle",
                "count": len(idle_rows),
                "avg_power_kw": _avg([abs(r.power_kw) for r in idle_rows]) or 0.0,
            },
        ],
        "cybersecurity_summary": {
            "total_events": len(alert_rows),
            "normal_count": normal_alerts,
            "warning_count": warning_alerts,
            "critical_count": critical_alerts,
            "synthetic_test_count": synthetic_alerts,
            "anomaly_rate_pct": anomaly_rate,
            "series": cyber_series,
            "categories": [
                {"category": k, "count": v}
                for k, v in sorted(cat_counts.items(), key=lambda item: -item[1])[:8]
            ],
        },
        "model_comparison": model_comparison,
        "breakdown_rows": breakdown_rows,
        "disclaimer": (
            "All figures are computed directly from stored PostgreSQL records and verified model "
            "evaluation files. No fabricated analytics or placeholder accuracy scores are returned."
        ),
    }


@router.get("/overview", summary="Compute real analytics strictly from PostgreSQL & model metadata")
def get_analytics_overview(
    time_range: str = Query(default="30d", alias="range", pattern="^(24h|7d|30d|90d|all)$"),
    vehicle_id: str = Query(default="all", max_length=64),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return _compute_analytics_payload(db, time_range=time_range, vehicle_id=vehicle_id)


@router.get("/export/csv", summary="Download real CSV analytics report generated from PostgreSQL")
def export_analytics_csv(
    time_range: str = Query(default="30d", alias="range", pattern="^(24h|7d|30d|90d|all)$"),
    vehicle_id: str = Query(default="all", max_length=64),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    payload = _compute_analytics_payload(db, time_range=time_range, vehicle_id=vehicle_id)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "timestamp",
            "vehicle_id",
            "voltage_v",
            "current_a",
            "temperature_c",
            "soc_pct",
            "soh_pct",
            "power_kw",
            "charging_status",
            "health_indicator",
            "data_source",
        ]
    )
    for row in payload["breakdown_rows"]:
        writer.writerow(
            [
                row["timestamp"],
                row["vehicle_id"],
                row["voltage_v"],
                row["current_a"],
                row["temperature_c"],
                row["soc_pct"] if row["soc_pct"] is not None else "",
                row["soh_pct"] if row["soh_pct"] is not None else "",
                row["power_kw"],
                row["charging_status"],
                row["health_indicator"],
                row["data_source"],
            ]
        )

    buf.seek(0)
    filename = f"ev-intelligence-analytics-{time_range}-{vehicle_id}.csv"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
