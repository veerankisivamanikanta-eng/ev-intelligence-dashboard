"""
Smart Charging Recommendation API.

Powered by the deterministic safety-constrained recommendation engine in
`app/services/smart_charging_service.py`. Does not physically control any EV/charger.
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.security import get_current_user

from app.services.smart_charging_service import compute_smart_charging_recommendation

router = APIRouter(
    prefix="/api/charging",
    tags=["Smart Charging"],
    dependencies=[Depends(get_current_user)],
)


class SmartChargingRequest(BaseModel):
    current_soc_pct: float = Field(..., ge=0.0, le=100.0, description="Current battery SOC (%)")
    target_soc_pct: float = Field(..., ge=0.0, le=100.0, description="Desired target SOC (%)")
    battery_temp_c: float = Field(..., ge=-20.0, le=70.0, description="Battery temperature (°C)")
    soh_pct: float = Field(default=93.2, ge=40.0, le=105.0, description="Battery SOH (%)")
    pack_capacity_kwh: float = Field(default=78.0, ge=10.0, le=250.0, description="Nominal pack capacity (kWh)")
    electricity_rate: float = Field(default=0.16, ge=0.01, le=5.0, description="Electricity rate per kWh")
    preferred_mode: Literal["eco", "balanced", "fast", "scheduled"] = Field(default="balanced")
    ambient_temp_c: float | None = Field(default=None, ge=-30.0, le=60.0)


@router.post("/recommend", summary="Generate safety-constrained smart charging recommendation")
def recommend_charging(payload: SmartChargingRequest) -> dict:
    return compute_smart_charging_recommendation(
        current_soc_pct=payload.current_soc_pct,
        target_soc_pct=payload.target_soc_pct,
        battery_temp_c=payload.battery_temp_c,
        soh_pct=payload.soh_pct,
        pack_capacity_kwh=payload.pack_capacity_kwh,
        electricity_rate=payload.electricity_rate,
        preferred_mode=payload.preferred_mode,
        ambient_temp_c=payload.ambient_temp_c,
    )
