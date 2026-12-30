"""
Reusable inference helpers for trained EV Intelligence battery ML models.

Guarantees:
- Lazy-loads saved joblib pipelines from `backend/models_artifacts/`.
- NEVER trains models automatically on backend startup.
- Raises ModelNotTrainedError honestly when no artifact exists for a task.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "models_artifacts"
REGISTRY_PATH = ARTIFACTS_DIR / "training_registry.json"

_MODEL_CACHE: dict[str, dict[str, Any]] = {}


class ModelNotTrainedError(RuntimeError):
    """Raised when inference is requested for a model that has not been trained yet."""


def _read_json(path: Path) -> dict[str, Any] | None:
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def get_all_model_statuses() -> dict[str, Any]:
    """Return actual training registry & live artifact availability for SOC, SOH, and RUL."""
    registry = _read_json(REGISTRY_PATH)
    models_meta: dict[str, Any] = {}

    default_tasks = {
        "soc": "State of Charge (SOC) Estimator",
        "soh": "State of Health (SOH) Estimator",
        "rul": "Remaining Useful Life (RUL) Estimator",
    }

    for task, display_name in default_tasks.items():
        metrics = _read_json(ARTIFACTS_DIR / f"{task}_metrics.json")
        artifact = ARTIFACTS_DIR / f"{task}_pipeline.joblib"
        if metrics and artifact.exists():
            models_meta[task] = metrics
        elif registry and task in registry.get("models", {}):
            models_meta[task] = registry["models"][task]
        else:
            models_meta[task] = {
                "task": task,
                "display_name": display_name,
                "status": "not_trained",
                "reason": (
                    "No trained model artifact exists yet. Place real Kaggle datasets in "
                    "`datasets/raw/`, run `python -m app.ml.run_pipeline`, then run "
                    "`python -m app.ml.model_trainer`."
                ),
                "test_metrics": None,
                "features": [],
            }

    return {
        "last_training_run_at": registry.get("last_training_run_at") if registry else None,
        "trained_count": sum(1 for m in models_meta.values() if m.get("status") == "trained"),
        "total_tasks": len(default_tasks),
        "models": models_meta,
    }


def _load_model_bundle(task: str) -> tuple[dict[str, Any], dict[str, Any]]:
    artifact_path = ARTIFACTS_DIR / f"{task}_pipeline.joblib"
    metrics_path = ARTIFACTS_DIR / f"{task}_metrics.json"

    if not artifact_path.exists() or not metrics_path.exists():
        raise ModelNotTrainedError(
            f"The '{task.upper()}' model has not been trained yet because prepared historical "
            "datasets with verified labels are not available. No fake predictions are returned."
        )

    mtime = artifact_path.stat().st_mtime
    cached = _MODEL_CACHE.get(task)
    if cached and cached.get("mtime") == mtime:
        return cached["bundle"], cached["metrics"]

    bundle = joblib.load(artifact_path)
    metrics = _read_json(metrics_path) or {}
    _MODEL_CACHE[task] = {"mtime": mtime, "bundle": bundle, "metrics": metrics}
    return bundle, metrics


def run_task_prediction(task: str, feature_values: dict[str, float]) -> dict[str, Any]:
    """Validate input features against the saved pipeline schema and run real inference."""
    bundle, metrics = _load_model_bundle(task)
    required_features: list[str] = bundle["features"]

    missing = [f for f in required_features if f not in feature_values]
    if missing:
        raise ValueError(
            f"Missing required feature(s) for '{task.upper()}' prediction: {', '.join(missing)}."
        )

    row = {f: float(feature_values[f]) for f in required_features}
    df_input = pd.DataFrame([row], columns=required_features)
    raw_pred = float(bundle["pipeline"].predict(df_input)[0])

    # Apply physically meaningful output bounds only for reporting
    if task == "soc":
        prediction = round(max(0.0, min(100.0, raw_pred)), 2)
        unit = "%"
    elif task == "soh":
        prediction = round(max(0.0, min(105.0, raw_pred)), 2)
        unit = "%"
    else:
        prediction = round(max(0.0, raw_pred), 1)
        unit = "cycles"

    return {
        "task": task,
        "prediction": prediction,
        "raw_prediction": round(raw_pred, 4),
        "unit": unit,
        "model_name": bundle.get("model_name"),
        "dataset_id": bundle.get("dataset_id"),
        "trained_at": bundle.get("trained_at"),
        "test_metrics": metrics.get("test_metrics"),
        "input_features": row,
        "disclaimer": "Estimate produced by a model trained on historical data — not certified live BMS telemetry.",
    }
