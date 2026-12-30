"""
Model 4: Smart Charging Recommendation Engine (Safety-Constrained Decision System).

Uses explicit electrochemical safety & longevity constraints over SOC, pack temperature,
ambient temperature, SOH, charging mode, and tariff rate. Transparently identifies itself
as a physics/safety rule engine (never claiming to be a trained neural network or physically
controlling an EV or charger).
"""

from __future__ import annotations

from typing import Any

MODE_CONFIG: dict[str, dict[str, Any]] = {
    "eco": {"label": "Eco Preservation", "nominal_kw": 7.4, "tariff_mult": 1.0, "thermal_rating": "Low"},
    "balanced": {"label": "Balanced Smart", "nominal_kw": 22.0, "tariff_mult": 1.0, "thermal_rating": "Moderate"},
    "fast": {"label": "DC Fast Boost", "nominal_kw": 110.0, "tariff_mult": 1.45, "thermal_rating": "Elevated"},
    "scheduled": {"label": "Off-Peak Window", "nominal_kw": 11.0, "tariff_mult": 0.72, "thermal_rating": "Low"},
}


def compute_smart_charging_recommendation(
    *,
    current_soc_pct: float,
    target_soc_pct: float,
    battery_temp_c: float,
    soh_pct: float,
    pack_capacity_kwh: float = 78.0,
    electricity_rate: float = 0.16,
    preferred_mode: str = "balanced",
    ambient_temp_c: float | None = None,
) -> dict[str, Any]:
    """Compute a safe, transparent smart-charging recommendation."""
    safety_flags: list[dict[str, str]] = []
    recommendations: list[str] = []

    req_mode = preferred_mode.lower()
    if req_mode not in MODE_CONFIG:
        req_mode = "balanced"

    chosen_mode = req_mode
    recommended_target = target_soc_pct

    # Constraint 1: High-temperature thermal derating / pause advisory
    if battery_temp_c >= 45.0:
        safety_flags.append(
            {
                "level": "critical",
                "code": "OVER_TEMP_PAUSE",
                "message": "Battery temperature ≥ 45°C — defer charging and actively cool pack before resuming.",
            }
        )
        max_power_kw = 0.0
        chosen_mode = "eco"
        recommendations.append("Pause active charging until pack temperature cools below 38°C.")
    elif battery_temp_c >= 40.0:
        safety_flags.append(
            {
                "level": "warning",
                "code": "THERMAL_DERATE_STRONG",
                "message": "Elevated battery temperature (40–45°C) — power capped at 7.4 kW AC.",
            }
        )
        max_power_kw = 7.4
        chosen_mode = "eco"
        recommendations.append("Avoid DC fast charging while battery temperature exceeds 40°C.")
    elif battery_temp_c >= 35.0:
        max_power_kw = min(MODE_CONFIG[req_mode]["nominal_kw"], 22.0)
        if MODE_CONFIG[req_mode]["nominal_kw"] > 22.0:
            chosen_mode = "balanced"
            safety_flags.append(
                {
                    "level": "warning",
                    "code": "THERMAL_DERATE_MODERATE",
                    "message": "Warm pack (35–40°C) — capped DC boost down to 22 kW Balanced Smart.",
                }
            )
            recommendations.append("Wait for ambient cooling or use Balanced Smart mode to protect cell health.")
    # Constraint 2: Cold-weather lithium-plating guard
    elif battery_temp_c < 5.0:
        safety_flags.append(
            {
                "level": "warning",
                "code": "COLD_TEMP_PLATING_GUARD",
                "message": "Cold pack (< 5°C) — capped at 7.4 kW AC to reduce lithium-plating risk.",
            }
        )
        max_power_kw = 7.4
        chosen_mode = "eco"
        recommendations.append("Pre-condition the battery pack before attempting higher-power charging.")
    else:
        max_power_kw = MODE_CONFIG[req_mode]["nominal_kw"]

    # Constraint 3: Aged pack protection (SOH < 85%)
    if soh_pct < 85.0 and max_power_kw > 22.0:
        max_power_kw = 22.0
        chosen_mode = "balanced"
        safety_flags.append(
            {
                "level": "info",
                "code": "SOH_LONGEVITY_CAP",
                "message": f"Pack SOH is {soh_pct:.1f}% (< 85%) — capped at 22 kW to limit accelerated degradation.",
            }
        )
        recommendations.append("Prefer gentle AC/balanced charging on aged packs to preserve remaining useful life.")

    # Constraint 4: Daily SOC saturation guidance
    if target_soc_pct > 85.0:
        recommended_target = 85.0
        recommendations.append(
            f"Target SOC {target_soc_pct:.0f}% exceeds 85%. For routine driving, capping at 80–85% reduces cathode stress."
        )
    else:
        recommendations.append("Target SOC is within the recommended daily longevity band (≤ 85%).")

    if current_soc_pct < 20.0:
        recommendations.append("Low SOC detected (< 20%) — begin charging promptly to avoid deep-discharge stress.")

    # Energy, effective power (accounts for ~92% efficiency & CC/CV taper above 80% SOC), duration & cost
    delta_soc = max(0.0, target_soc_pct - current_soc_pct)
    usable_capacity = pack_capacity_kwh * max(0.5, soh_pct / 100.0)
    energy_needed_kwh = (delta_soc / 100.0) * usable_capacity

    if max_power_kw <= 0.0 or delta_soc == 0.0:
        duration_min = 0.0
    else:
        efficiency = 0.84 if target_soc_pct > 85.0 else 0.92
        effective_kw = max_power_kw * efficiency
        duration_min = (energy_needed_kwh / effective_kw) * 60.0

    effective_rate = electricity_rate * MODE_CONFIG[chosen_mode]["tariff_mult"]
    estimated_cost = energy_needed_kwh * effective_rate

    if ambient_temp_c is not None and ambient_temp_c > 36.0:
        recommendations.append("High ambient temperature detected — consider scheduling charging overnight.")

    return {
        "engine_type": "safety_constrained_rule_engine",
        "engine_label": "Safety & Longevity Rule Engine (Deterministic)",
        "requested_mode": req_mode,
        "recommended_mode": chosen_mode,
        "recommended_mode_label": MODE_CONFIG[chosen_mode]["label"],
        "recommended_max_power_kw": round(max_power_kw, 1),
        "recommended_target_soc_pct": round(recommended_target, 1),
        "thermal_rating": MODE_CONFIG[chosen_mode]["thermal_rating"],
        "estimated_energy_kwh": round(energy_needed_kwh, 2),
        "estimated_duration_min": round(duration_min, 1),
        "effective_tariff_per_kwh": round(effective_rate, 3),
        "estimated_cost": round(estimated_cost, 2),
        "safety_flags": safety_flags,
        "recommendations": recommendations,
        "assumptions": [
            f"Usable pack capacity adjusted proportionally by SOH ({soh_pct:.1f}% of {pack_capacity_kwh:.0f} kWh nominal).",
            "Assumes 92% AC/DC transfer efficiency up to 85% SOC and 84% average with CC/CV taper above 85%.",
            "Off-peak tariff multiplier (0.72×) and DC fast multiplier (1.45×) are illustrative rate factors.",
        ],
        "limitations": [
            "Recommendation engine does NOT physically control any EV, BMS, or charging station.",
            "No trained EV charging ML model is loaded until `ev_battery_charging` dataset is processed and trained.",
            "Thermal limits are conservative generic lithium-ion bounds and may differ by cell chemistry (e.g., LFP vs NMC).",
        ],
    }
