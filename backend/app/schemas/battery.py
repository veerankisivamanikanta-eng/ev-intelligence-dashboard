from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class BatteryReadingCreate(BaseModel):
    """Validated sensor reading payload for battery telemetry ingestion."""

    vehicle_id: str = Field(default="EV-DEMO-78KWH-01", min_length=2, max_length=64)
    recorded_at: datetime | None = Field(default=None, description="ISO-8601 timestamp (defaults to UTC now)")
    voltage_v: float = Field(..., ge=0.0, le=1200.0, description="Pack voltage in Volts (0–1200 V)")
    current_a: float = Field(..., ge=-500.0, le=500.0, description="Current in Amps (+ charging, - discharging)")
    temperature_c: float = Field(..., ge=-40.0, le=100.0, description="Mean pack temperature (°C)")
    soc_pct: float | None = Field(default=None, ge=0.0, le=100.0, description="State of Charge (%)")
    soh_pct: float | None = Field(default=None, ge=0.0, le=120.0, description="State of Health (%)")
    data_source: Literal["api_ingested", "historical_replay", "simulated_replay"] = Field(
        default="api_ingested"
    )


class BatteryReadingResponse(BaseModel):
    id: int
    vehicle_id: str
    recorded_at: datetime
    voltage_v: float
    current_a: float
    temperature_c: float
    soc_pct: float | None
    soh_pct: float | None
    power_kw: float
    charging_status: str
    health_indicator: str
    predicted_soc_pct: float | None
    predicted_soh_pct: float | None
    data_source: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BatteryHistorySummary(BaseModel):
    total_records: int
    avg_voltage_v: float | None
    avg_current_a: float | None
    avg_temperature_c: float | None
    min_temperature_c: float | None
    max_temperature_c: float | None
    avg_soc_pct: float | None
    avg_soh_pct: float | None
    charging_records: int
    discharging_records: int
    idle_records: int


class BatteryHistoryResponse(BaseModel):
    vehicle_id: str
    range: str
    has_data: bool
    latest: BatteryReadingResponse | None
    readings: list[BatteryReadingResponse]
    summary: BatteryHistorySummary
    data_sources_present: list[str]
    ml_models: dict[str, Any]
    disclaimer: str
