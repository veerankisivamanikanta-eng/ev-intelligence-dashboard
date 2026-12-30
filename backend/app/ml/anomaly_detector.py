"""
EV Intelligence — AI-Based Telemetry Anomaly Detection Service

Approach selected based on actual dataset availability:
  - Because NO labelled EV/CAN-bus cyberattack dataset is loaded locally yet,
    we do NOT fabricate attack labels or report fake accuracy/F1 scores.
  - Combines:
      1. Unsupervised `IsolationForest` (scikit-learn) trained ONLY when >= 20
         real historical `battery_readings` records are present in PostgreSQL.
      2. Transparent telemetry consistency & rate-of-change rules (works immediately
         on voltage, current, temperature, SOC, step deltas, and optional packet timing).

Explicit limitation:
  Battery telemetry anomaly detection identifies abnormal physical/signal patterns;
  it does NOT prove detection of every real cyberattack.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "models_artifacts"
IF_MODEL_PATH = ARTIFACTS_DIR / "cyber_isolation_forest.joblib"
IF_META_PATH = ARTIFACTS_DIR / "cyber_isolation_forest_meta.json"

CORE_FEATURES = ["voltage_v", "current_a", "temperature_c", "soc_pct"]
MIN_BASELINE_ROWS = 20

_IF_CACHE: dict[str, Any] = {}


def get_isolation_forest_status() -> dict[str, Any]:
    if not IF_MODEL_PATH.exists() or not IF_META_PATH.exists():
        return {
            "status": "not_trained",
            "algorithm": "IsolationForest (unsupervised)",
            "reason": (
                f"Requires at least {MIN_BASELINE_ROWS} stored battery_readings in PostgreSQL "
                "(no labelled cyberattack dataset loaded; no fake accuracy reported)."
            ),
            "training_rows": 0,
            "trained_at": None,
        }
    try:
        meta = json.loads(IF_META_PATH.read_text(encoding="utf-8"))
        return {"status": "trained", **meta}
    except (OSError, json.JSONDecodeError):
        return {"status": "not_trained", "algorithm": "IsolationForest", "training_rows": 0}


def train_isolation_forest_baseline(rows: list[dict[str, float]]) -> dict[str, Any]:
    """Train an unsupervised IsolationForest strictly on supplied historical telemetry rows."""
    if len(rows) < MIN_BASELINE_ROWS:
        raise ValueError(
            f"Need at least {MIN_BASELINE_ROWS} battery telemetry rows to fit an Isolation Forest baseline "
            f"(currently have {len(rows)})."
        )

    df = pd.DataFrame(rows)
    available = [c for c in CORE_FEATURES if c in df.columns and df[c].notna().any()]
    if len(available) < 3:
        raise ValueError("At least 3 numeric telemetry features are required to train Isolation Forest.")

    X = df[available].apply(pd.to_numeric, errors="coerce")
    medians = {c: float(X[c].median()) for c in available}
    X = X.fillna(medians)

    pipeline = Pipeline(
        [
            ("scaler", StandardScaler()),
            ("model", IsolationForest(n_estimators=150, contamination=0.05, random_state=42)),
        ]
    )
    pipeline.fit(X)

    # Calibrate reference decision_function range from training rows for normalized [0, 1] scoring
    scores = pipeline.decision_function(X)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    trained_at = datetime.now(timezone.utc).isoformat()

    bundle = {
        "pipeline": pipeline,
        "features": available,
        "medians": medians,
        "score_min": float(np.min(scores)),
        "score_max": float(np.max(scores)),
        "trained_at": trained_at,
    }
    joblib.dump(bundle, IF_MODEL_PATH)

    meta = {
        "algorithm": "IsolationForest (unsupervised)",
        "features": available,
        "training_rows": int(len(X)),
        "contamination_prior": 0.05,
        "trained_at": trained_at,
        "accuracy_metrics": None,
        "note": "Unsupervised anomaly baseline — no labelled attack dataset used, so precision/recall/F1 are intentionally not reported.",
    }
    IF_META_PATH.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    _IF_CACHE.clear()
    return {"status": "trained", **meta}


def _score_with_isolation_forest(feature_map: dict[str, float | None]) -> tuple[bool, float] | None:
    if not IF_MODEL_PATH.exists():
        return None
    try:
        mtime = IF_MODEL_PATH.stat().st_mtime
        if _IF_CACHE.get("mtime") != mtime:
            _IF_CACHE["mtime"] = mtime
            _IF_CACHE["bundle"] = joblib.load(IF_MODEL_PATH)
        bundle = _IF_CACHE["bundle"]
        row = {}
        for col in bundle["features"]:
            val = feature_map.get(col)
            row[col] = float(val) if val is not None else float(bundle["medians"][col])
        df_row = pd.DataFrame([row], columns=bundle["features"])
        pred = int(bundle["pipeline"].predict(df_row)[0])  # -1 anomaly, +1 normal
        raw_df = float(bundle["pipeline"].decision_function(df_row)[0])
        # Map higher raw score (more normal) -> lower risk score near 0; negative -> high risk near 1
        norm_score = float(np.clip(0.5 - raw_df * 2.4, 0.02, 0.98))
        return (pred == -1), round(norm_score, 3)
    except Exception:
        return None


def analyze_telemetry(
    *,
    voltage_v: float,
    current_a: float,
    temperature_c: float,
    soc_pct: float | None = None,
    delta_voltage_v: float | None = None,
    delta_current_a: float | None = None,
    delta_temp_c: float | None = None,
    delta_soc_pct: float | None = None,
    packet_interval_ms: float | None = None,
) -> dict[str, Any]:
    """Run telemetry consistency rules + optional unsupervised IsolationForest scoring."""
    findings: list[dict[str, str]] = []
    rule_score = 0.12

    # 1. Range / physical anomaly checks (400V nominal EV pack bounds)
    if voltage_v < 240.0 or voltage_v > 460.0:
        findings.append(
            {
                "code": "ABNORMAL_VOLTAGE_LEVEL",
                "severity": "critical",
                "message": f"Voltage {voltage_v:.1f} V outside expected 400V-class pack window (240–460 V).",
            }
        )
        rule_score = max(rule_score, 0.88)

    if temperature_c >= 45.0 or temperature_c <= -10.0:
        findings.append(
            {
                "code": "THERMAL_THRESHOLD_BREACH",
                "severity": "critical",
                "message": f"Battery temperature {temperature_c:.1f}°C breached safe monitoring threshold (-10 to 45°C).",
            }
        )
        rule_score = max(rule_score, 0.86)
    elif temperature_c >= 39.0:
        findings.append(
            {
                "code": "ELEVATED_TEMPERATURE",
                "severity": "warning",
                "message": f"Elevated battery temperature ({temperature_c:.1f}°C) approaching upper operating limit.",
            }
        )
        rule_score = max(rule_score, 0.62)

    if abs(current_a) > 280.0:
        findings.append(
            {
                "code": "EXTREME_CURRENT_SPIKE",
                "severity": "critical",
                "message": f"Current magnitude {abs(current_a):.1f} A exceeds expected 280 A operational envelope.",
            }
        )
        rule_score = max(rule_score, 0.85)

    # 2. Sudden abnormal rate-of-change checks (comparing against previous reading when available)
    if delta_voltage_v is not None and abs(delta_voltage_v) > 25.0:
        findings.append(
            {
                "code": "SUDDEN_VOLTAGE_JUMP",
                "severity": "critical" if abs(delta_voltage_v) > 45.0 else "warning",
                "message": f"Abrupt voltage jump of {delta_voltage_v:+.1f} V between consecutive telemetry frames.",
            }
        )
        rule_score = max(rule_score, 0.84 if abs(delta_voltage_v) > 45.0 else 0.66)

    if delta_current_a is not None and abs(delta_current_a) > 160.0:
        findings.append(
            {
                "code": "SUDDEN_CURRENT_STEP",
                "severity": "warning",
                "message": f"Rapid current step of {delta_current_a:+.1f} A detected between consecutive frames.",
            }
        )
        rule_score = max(rule_score, 0.64)

    if delta_temp_c is not None and abs(delta_temp_c) > 8.0:
        findings.append(
            {
                "code": "RAPID_THERMAL_DELTA",
                "severity": "critical",
                "message": f"Physically implausible sudden temperature shift ({delta_temp_c:+.1f}°C) between samples.",
            }
        )
        rule_score = max(rule_score, 0.89)

    if delta_soc_pct is not None and abs(delta_soc_pct) > 15.0:
        findings.append(
            {
                "code": "ABRUPT_SOC_JUMP",
                "severity": "warning",
                "message": f"Sudden SOC discontinuity of {delta_soc_pct:+.1f}% detected.",
            }
        )
        rule_score = max(rule_score, 0.72)

    # 3. Telemetry physics consistency (spoofed sign conflict)
    if current_a > 20.0 and delta_soc_pct is not None and delta_soc_pct < -5.0:
        findings.append(
            {
                "code": "SOC_CURRENT_INCONSISTENCY",
                "severity": "critical",
                "message": (
                    f"Contradictory telemetry: charging current ({current_a:+.1f} A) reported alongside "
                    f"falling SOC ({delta_soc_pct:+.1f}%). Possible sensor fault or spoofed payload."
                ),
            }
        )
        rule_score = max(rule_score, 0.91)

    # 4. Optional communication timing anomaly (ONLY evaluated when supplied)
    if packet_interval_ms is not None and (packet_interval_ms < 15.0 or packet_interval_ms > 250.0):
        sev = "critical" if (packet_interval_ms < 5.0 or packet_interval_ms > 600.0) else "warning"
        findings.append(
            {
                "code": "ABNORMAL_FRAME_TIMING",
                "severity": sev,
                "message": f"Frame interval {packet_interval_ms:.1f} ms outside expected 15–250 ms telemetry cadence.",
            }
        )
        rule_score = max(rule_score, 0.82 if sev == "critical" else 0.65)

    # 5. Optional unsupervised Isolation Forest score
    if_res = _score_with_isolation_forest(
        {
            "voltage_v": voltage_v,
            "current_a": current_a,
            "temperature_c": temperature_c,
            "soc_pct": soc_pct,
        }
    )
    method = "telemetry_consistency_rules"
    if if_res is not None:
        if_is_anom, if_score = if_res
        method = "isolation_forest+telemetry_rules"
        if if_is_anom and not findings:
            findings.append(
                {
                    "code": "ISOLATION_FOREST_OUTLIER",
                    "severity": "warning",
                    "message": "Unsupervised Isolation Forest flagged this telemetry vector as an outlier vs baseline.",
                }
            )
        final_score = round(max(rule_score, if_score), 3)
    else:
        final_score = round(rule_score, 3)

    if any(f["severity"] == "critical" for f in findings):
        severity = "critical"
        event_type = findings[0]["code"].replace("_", " ").title()
        recommendation = (
            "Cross-check raw BMS sensors against gateway logs, rate-limit diagnostic access, "
            "and quarantine anomalous telemetry until verified."
        )
    elif findings or final_score >= 0.60:
        severity = "warning"
        event_type = findings[0]["code"].replace("_", " ").title() if findings else "Elevated Anomaly Score"
        recommendation = (
            "Inspect recent telemetry delta and confirm operating mode matches charger/drive state."
        )
    else:
        severity = "normal"
        event_type = "Normal telemetry activity"
        recommendation = "No action required. Telemetry consistent with expected baseline bounds."

    is_anomaly = severity != "normal"

    return {
        "is_anomaly": is_anomaly,
        "status": "anomalous" if is_anomaly else "normal",
        "severity": severity,
        "event_type": event_type,
        "anomaly_score": final_score,
        "risk_score": int(round(final_score * 100)),
        "detection_method": method,
        "triggered_checks": findings,
        "details": " ".join(f["message"] for f in findings)
        if findings
        else "All checked voltage, current, temperature, and consistency signals stayed within expected bounds.",
        "recommendation": recommendation,
        "limitation_notice": (
            "Telemetry anomaly detection identifies abnormal signal patterns only; "
            "it does not prove detection of every real cyberattack."
        ),
    }
