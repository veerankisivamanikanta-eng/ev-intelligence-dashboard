from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class TelemetryAnalyzeRequest(BaseModel):
    vehicle_id: str = Field(default="EV-DEMO-78KWH-01", min_length=2, max_length=64)
    source: str = Field(default="BMS-Gateway-CAN0", min_length=2, max_length=64)
    voltage_v: float = Field(..., ge=0.0, le=1200.0)
    current_a: float = Field(..., ge=-500.0, le=500.0)
    temperature_c: float = Field(..., ge=-40.0, le=100.0)
    soc_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    delta_voltage_v: float | None = Field(default=None, ge=-1000.0, le=1000.0)
    delta_current_a: float | None = Field(default=None, ge=-1000.0, le=1000.0)
    delta_temp_c: float | None = Field(default=None, ge=-100.0, le=100.0)
    delta_soc_pct: float | None = Field(default=None, ge=-100.0, le=100.0)
    packet_interval_ms: float | None = Field(default=None, ge=0.0, le=60000.0)
    is_synthetic_test: bool = Field(
        default=False,
        description="Explicitly marks synthetic test cases vs real telemetry records.",
    )


class SecurityAlertResponse(BaseModel):
    id: int
    alert_code: str
    vehicle_id: str
    detected_at: datetime
    event_type: str
    source: str
    severity: str
    is_anomaly: bool
    anomaly_score: float
    risk_score: int
    detection_method: str
    details: str
    recommendation: str
    is_synthetic_test: bool
    telemetry_snapshot: dict[str, Any]


class AlertsSummaryResponse(BaseModel):
    total_analyzed: int
    normal_count: int
    warning_count: int
    critical_count: int
    synthetic_test_count: int
    posture_score: int
    overall_status: str
    isolation_forest: dict[str, Any]
    alerts: list[SecurityAlertResponse]
    limitation_notice: str
