"""
EV Intelligence — Real Battery ML Training & Evaluation Pipeline

Models supported:
  1. SOC Regression (`soc`)
  2. SOH Regression (`soh`)
  3. RUL Regression (`rul`)

Usage (Windows PowerShell from backend/):
    .\.venv\Scripts\python.exe -m app.ml.model_trainer

STRICT INTEGRITY RULES:
- Never runs automatically on backend startup.
- Inspects actual prepared splits under `datasets/splits/` before training.
- Never fabricates datasets, labels, or evaluation metrics.
- Prevents battery/cycle data leakage using GroupKFold (when >= 3 battery_ids)
  or TimeSeriesSplit / chronological ordering.
- Bundles preprocessing pipeline (SimpleImputer + StandardScaler) together with
  each trained estimator via joblib so inference matches training exactly.
"""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import (
    ExtraTreesRegressor,
    GradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, GroupKFold, KFold, TimeSeriesSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASETS_DIR = PROJECT_ROOT / "datasets"
SPLITS_DIR = DATASETS_DIR / "splits"
REPORTS_DIR = DATASETS_DIR / "reports"
ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "models_artifacts"
REGISTRY_OUT = ARTIFACTS_DIR / "training_registry.json"

RANDOM_SEED = 42

# Task definitions mapped to candidate real prepared datasets & explicit target column names
TASK_SPECS: dict[str, dict[str, Any]] = {
    "soc": {
        "display_name": "State of Charge (SOC) Estimator",
        "target_unit": "%",
        "candidate_datasets": ["soc_soh_batteries", "ev_battery_charging"],
        "target_candidates": ["soc", "soc_pct", "state_of_charge", "state_of_charge_pct"],
        "excluded_feature_keywords": ["soc", "state_of_charge", "rul", "soh", "id", "filename", "start_time", "timestamp"],
        "note": "Requires an explicit SOC target column in the prepared split. Does not fabricate Coulomb-counted labels silently.",
    },
    "soh": {
        "display_name": "State of Health (SOH) Estimator",
        "target_unit": "%",
        "candidate_datasets": ["nasa_battery_cycle_level", "soc_soh_batteries", "nasa_battery_dataset"],
        "target_candidates": ["soh", "soh_pct", "state_of_health", "state_of_health_pct"],
        "excluded_feature_keywords": ["soh", "state_of_health", "rul", "remaining_useful_life", "id", "filename", "start_time", "timestamp"],
        "note": "Requires an explicit SOH target column (e.g., nasa_battery_cycle_level).",
    },
    "rul": {
        "display_name": "Remaining Useful Life (RUL) Estimator",
        "target_unit": "cycles",
        "candidate_datasets": ["nasa_battery_cycle_level", "nasa_battery_dataset"],
        "target_candidates": ["rul", "rul_cycles", "remaining_useful_life", "remaining_cycles"],
        "excluded_feature_keywords": ["rul", "remaining_useful_life", "remaining_cycles", "id", "filename", "start_time", "timestamp"],
        "note": "Requires an explicit RUL cycle-life target column without future cycle leakage.",
    },
}


def _file_sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def _detect_column(df: pd.DataFrame, candidates: list[str]) -> str | None:
    lower_map = {str(c).lower(): str(c) for c in df.columns}
    for cand in candidates:
        if cand in lower_map:
            return lower_map[cand]
    return None


def _select_numeric_features(
    df: pd.DataFrame,
    target_col: str,
    group_col: str | None,
    excluded_keywords: list[str],
) -> list[str]:
    selected: list[str] = []
    for col in df.columns:
        low = str(col).lower()
        if col == target_col or (group_col and col == group_col):
            continue
        if not pd.api.types.is_numeric_dtype(df[col]):
            continue
        if any(kw in low for kw in excluded_keywords):
            continue
        # Ensure column has at least 2 distinct observed values
        if df[col].dropna().nunique() < 2:
            continue
        selected.append(str(col))
    return selected


def _build_candidate_models() -> dict[str, tuple[Pipeline, dict[str, list[Any]]]]:
    """Multiple suitable regression algorithms bundled with preprocessing pipelines."""
    return {
        "Ridge": (
            Pipeline(
                [
                    ("imputer", SimpleImputer(strategy="median")),
                    ("scaler", StandardScaler()),
                    ("model", Ridge()),
                ]
            ),
            {"model__alpha": [0.1, 1.0, 10.0]},
        ),
        "RandomForestRegressor": (
            Pipeline(
                [
                    ("imputer", SimpleImputer(strategy="median")),
                    ("model", RandomForestRegressor(random_state=RANDOM_SEED, n_jobs=-1)),
                ]
            ),
            {
                "model__n_estimators": [120, 220],
                "model__max_depth": [None, 12],
                "model__min_samples_leaf": [1, 3],
            },
        ),
        "ExtraTreesRegressor": (
            Pipeline(
                [
                    ("imputer", SimpleImputer(strategy="median")),
                    ("model", ExtraTreesRegressor(random_state=RANDOM_SEED, n_jobs=-1)),
                ]
            ),
            {
                "model__n_estimators": [120, 220],
                "model__max_depth": [None, 14],
            },
        ),
        "GradientBoostingRegressor": (
            Pipeline(
                [
                    ("imputer", SimpleImputer(strategy="median")),
                    ("model", GradientBoostingRegressor(random_state=RANDOM_SEED)),
                ]
            ),
            {
                "model__n_estimators": [100, 180],
                "model__learning_rate": [0.05, 0.1],
                "model__max_depth": [3, 4],
            },
        ),
    }


def _evaluate_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "r2": round(r2, 4),
    }


def _locate_prepared_dataset(task_key: str, spec: dict[str, Any]) -> dict[str, Any] | None:
    """Find the first real prepared train/test split containing an explicit target column."""
    for ds_id in spec["candidate_datasets"]:
        train_path = SPLITS_DIR / f"{ds_id}_train.csv"
        test_path = SPLITS_DIR / f"{ds_id}_test.csv"
        if not train_path.exists() or not test_path.exists():
            continue

        train_df = pd.read_csv(train_path)
        test_df = pd.read_csv(test_path)
        target_col = _detect_column(train_df, spec["target_candidates"])
        if not target_col or target_col not in test_df.columns:
            print(f"[SKIP] {task_key} / {ds_id}: no explicit target column matching {spec['target_candidates']}")
            continue

        group_col = _detect_column(train_df, ["battery_id", "cell_id", "pack_id"])
        features = _select_numeric_features(
            train_df,
            target_col=target_col,
            group_col=group_col,
            excluded_keywords=spec["excluded_feature_keywords"],
        )
        if not features:
            print(f"[SKIP] {task_key} / {ds_id}: no valid numeric feature columns available.")
            continue

        return {
            "dataset_id": ds_id,
            "train_path": train_path,
            "test_path": test_path,
            "train_df": train_df,
            "test_df": test_df,
            "target_col": target_col,
            "group_col": group_col,
            "features": features,
        }
    return None


def train_single_task(
    task_key: str,
    spec: dict[str, Any],
    dataset_bundle: dict[str, Any],
) -> dict[str, Any]:
    """Compare algorithms with leakage-safe CV, tune best params, evaluate on held-out test, save joblib."""
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    ds_id = dataset_bundle["dataset_id"]
    train_df = dataset_bundle["train_df"].dropna(subset=[dataset_bundle["target_col"]]).copy()
    test_df = dataset_bundle["test_df"].dropna(subset=[dataset_bundle["target_col"]]).copy()
    features: list[str] = dataset_bundle["features"]
    target_col: str = dataset_bundle["target_col"]
    group_col: str | None = dataset_bundle["group_col"]

    X_train = train_df[features]
    y_train = pd.to_numeric(train_df[target_col], errors="coerce").to_numpy()
    X_test = test_df[features]
    y_test = pd.to_numeric(test_df[target_col], errors="coerce").to_numpy()

    # Drop any rows where target could not coerce to float
    tr_ok = np.isfinite(y_train)
    te_ok = np.isfinite(y_test)
    X_train, y_train, train_df = X_train.iloc[tr_ok], y_train[tr_ok], train_df.iloc[tr_ok]
    X_test, y_test = X_test.iloc[te_ok], y_test[te_ok]

    # Choose leakage-safe cross-validation splitter
    groups_arg = None
    if group_col and train_df[group_col].dropna().nunique() >= 3:
        n_groups = min(5, int(train_df[group_col].nunique()))
        cv_splitter = GroupKFold(n_splits=n_groups)
        groups_arg = train_df[group_col].astype(str).to_numpy()
        cv_name = f"GroupKFold(n_splits={n_groups}, group='{group_col}')"
    elif _detect_column(train_df, ["cycle", "cycle_index", "test_id"]):
        n_splits = min(5, max(2, len(X_train) // 25))
        cv_splitter = TimeSeriesSplit(n_splits=n_splits)
        cv_name = f"TimeSeriesSplit(n_splits={n_splits})"
    else:
        n_splits = min(5, max(2, len(X_train) // 10))
        cv_splitter = KFold(n_splits=n_splits, shuffle=True, random_state=RANDOM_SEED)
        cv_name = f"KFold(n_splits={n_splits}, shuffle=True, seed={RANDOM_SEED})"

    candidates = _build_candidate_models()
    comparison: list[dict[str, Any]] = []
    best_model_name = ""
    best_cv_rmse = float("inf")
    best_estimator: Pipeline | None = None
    best_params: dict[str, Any] = {}

    for model_name, (pipeline, param_grid) in candidates.items():
        search = GridSearchCV(
            estimator=pipeline,
            param_grid=param_grid,
            scoring="neg_root_mean_squared_error",
            cv=cv_splitter,
            n_jobs=-1,
            refit=True,
        )
        if groups_arg is not None:
            search.fit(X_train, y_train, groups=groups_arg)
        else:
            search.fit(X_train, y_train)

        cv_rmse = float(-search.best_score_)
        comparison.append(
            {
                "algorithm": model_name,
                "cv_rmse": round(cv_rmse, 4),
                "best_params": search.best_params_,
            }
        )
        if cv_rmse < best_cv_rmse:
            best_cv_rmse = cv_rmse
            best_model_name = model_name
            best_estimator = search.best_estimator_
            best_params = search.best_params_

    assert best_estimator is not None
    y_test_pred = best_estimator.predict(X_test)
    test_metrics = _evaluate_predictions(y_test, y_test_pred)

    # Feature input bounds from training split for API validation guidance
    feature_ranges: dict[str, dict[str, float]] = {}
    for f in features:
        col_vals = pd.to_numeric(X_train[f], errors="coerce").dropna()
        if len(col_vals) > 0:
            feature_ranges[f] = {
                "min": round(float(col_vals.min()), 4),
                "max": round(float(col_vals.max()), 4),
                "median": round(float(col_vals.median()), 4),
            }

    model_path = ARTIFACTS_DIR / f"{task_key}_pipeline.joblib"
    metrics_path = ARTIFACTS_DIR / f"{task_key}_metrics.json"
    trained_at = datetime.now(timezone.utc).isoformat()

    joblib.dump(
        {
            "task": task_key,
            "pipeline": best_estimator,
            "features": features,
            "target_col": target_col,
            "model_name": best_model_name,
            "trained_at": trained_at,
            "dataset_id": ds_id,
        },
        model_path,
    )

    metadata = {
        "task": task_key,
        "display_name": spec["display_name"],
        "status": "trained",
        "model_name": best_model_name,
        "target_column": target_col,
        "target_unit": spec["target_unit"],
        "dataset_id": ds_id,
        "train_csv_hash": _file_sha256(dataset_bundle["train_path"]),
        "test_csv_hash": _file_sha256(dataset_bundle["test_path"]),
        "rows_train": int(len(X_train)),
        "rows_test": int(len(X_test)),
        "features": features,
        "feature_ranges": feature_ranges,
        "cv_strategy": cv_name,
        "best_params": best_params,
        "best_cv_rmse": round(best_cv_rmse, 4),
        "test_metrics": test_metrics,
        "algorithm_comparison": sorted(comparison, key=lambda c: c["cv_rmse"]),
        "artifact_file": model_path.name,
        "trained_at": trained_at,
        "historical_data_warning": "Trained on historical recorded datasets. Predictions are model estimates, not certified safety telemetry.",
    }
    metrics_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(
        f"[TRAINED] {task_key} ({best_model_name}) on {ds_id}: "
        f"MAE={test_metrics['mae']} RMSE={test_metrics['rmse']} R2={test_metrics['r2']}"
    )
    return metadata


def run_training() -> dict[str, Any]:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    run_ts = datetime.now(timezone.utc).isoformat()
    results: dict[str, Any] = {}

    for task_key, spec in TASK_SPECS.items():
        bundle = _locate_prepared_dataset(task_key, spec)
        if bundle is None:
            print(
                f"[AWAITING_DATASET] {task_key}: no prepared split with target {spec['target_candidates']} found."
            )
            results[task_key] = {
                "task": task_key,
                "display_name": spec["display_name"],
                "target_unit": spec["target_unit"],
                "status": "not_trained",
                "reason": (
                    f"No prepared train/test split with an explicit target label "
                    f"({', '.join(spec['target_candidates'])}) was found in datasets/splits/."
                ),
                "candidate_datasets": spec["candidate_datasets"],
                "note": spec["note"],
                "test_metrics": None,
                "features": [],
            }
            continue

        try:
            results[task_key] = train_single_task(task_key, spec, bundle)
        except Exception as exc:
            print(f"[ERROR] {task_key}: {exc}")
            results[task_key] = {
                "task": task_key,
                "display_name": spec["display_name"],
                "status": "error",
                "reason": f"{exc.__class__.__name__}: {exc}",
                "test_metrics": None,
            }

    registry = {
        "registry_version": "1.0.0",
        "last_training_run_at": run_ts,
        "random_seed": RANDOM_SEED,
        "models": results,
    }
    REGISTRY_OUT.write_text(json.dumps(registry, indent=2), encoding="utf-8")
    print(f"REGISTRY_SAVED: {REGISTRY_OUT}")
    return registry


if __name__ == "__main__":
    run_training()
