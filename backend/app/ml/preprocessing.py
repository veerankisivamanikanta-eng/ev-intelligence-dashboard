"""
Reproducible, leakage-safe preprocessing pipeline for real battery datasets.

Key guarantees:
- Never fabricates missing rows, measurements, or labels.
- Imputers (median / mode) are FIT ONLY ON THE TRAINING SPLIT and applied to test.
- Splits prefer `GroupShuffleSplit` by `battery_id` to prevent cross-cycle leakage.
- When only one battery exists, falls back to a chronological cycle/index split (no shuffle).
"""

from __future__ import annotations

import re
from typing import Any

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit, train_test_split


def normalize_column_name(name: str) -> str:
    s = str(name).strip().lower()
    s = s.replace("°c", "c").replace("%", "pct").replace("Ω", "ohm")
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return s or "col"


def _match_physical_bound(col_name: str, bounds: dict[str, dict[str, float]]) -> dict[str, float] | None:
    if col_name in bounds:
        return bounds[col_name]
    if "soc" in col_name and "pct" in col_name:
        return bounds.get("soc_pct")
    if "soh" in col_name:
        return bounds.get("soh_pct")
    if "ambient" in col_name and "temp" in col_name:
        return bounds.get("ambient_temperature_c")
    if "temp" in col_name:
        return bounds.get("temperature_c")
    if "voltage" in col_name:
        return bounds.get("voltage_v")
    if "capacity" in col_name:
        return bounds.get("capacity_ah")
    if "duration" in col_name and "class" not in col_name:
        return bounds.get("charging_duration_min")
    if col_name == "rul" or "rul_" in col_name:
        return bounds.get("rul_cycles")
    return None


def _detect_group_column(df: pd.DataFrame, configured: str | None) -> str | None:
    if configured:
        norm = normalize_column_name(configured)
        if norm in df.columns:
            return norm
    for candidate in ("battery_id", "cell_id", "pack_id", "device_id", "vehicle_id"):
        if candidate in df.columns:
            return candidate
    return None


def _detect_cycle_column(df: pd.DataFrame, configured: str | None) -> str | None:
    if configured:
        norm = normalize_column_name(configured)
        if norm in df.columns:
            return norm
    for candidate in ("cycle", "cycle_index", "cycle_number", "test_id"):
        if candidate in df.columns:
            return candidate
    return None


def preprocess_and_split(
    df_raw: pd.DataFrame,
    dataset_meta: dict[str, Any],
    config: dict[str, Any],
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, dict[str, Any]]:
    """
    Clean raw DataFrame and produce leakage-safe train/test splits.
    Returns `(clean_df, train_df, test_df, log_dict)`.
    """
    log: dict[str, Any] = {
        "rows_raw": int(len(df_raw)),
        "cols_raw": int(df_raw.shape[1]),
        "column_mapping": {},
        "dropped_columns_high_missing": [],
        "duplicates_removed": 0,
        "invalid_readings_removed": {},
        "target_missing_rows_dropped": 0,
        "imputation_values_fit_on_train": {},
        "split_method": "",
        "rows_clean": 0,
        "rows_train": 0,
        "rows_test": 0,
        "train_groups": [],
        "test_groups": [],
    }

    df = df_raw.copy()
    mapping = {str(c): normalize_column_name(str(c)) for c in df.columns}
    df.columns = list(mapping.values())
    log["column_mapping"] = mapping

    # 1. Deduplication
    if config.get("deduplication", {}).get("enabled", True):
        before = len(df)
        df = df.drop_duplicates(keep=config["deduplication"].get("keep", "first"))
        log["duplicates_removed"] = int(before - len(df))

    # 2. Drop columns exceeding missingness threshold (never drop targets/group/cycle columns)
    miss_cfg = config.get("missing_values", {})
    max_miss_ratio = float(miss_cfg.get("drop_column_if_missing_pct_above", 0.6))
    protected_cols = {
        normalize_column_name(c) for c in (dataset_meta.get("target_columns") or [])
    }
    group_col = _detect_group_column(df, dataset_meta.get("group_column"))
    cycle_col = _detect_cycle_column(df, dataset_meta.get("cycle_column"))
    if group_col:
        protected_cols.add(group_col)
    if cycle_col:
        protected_cols.add(cycle_col)

    for col in list(df.columns):
        if col in protected_cols:
            continue
        miss_ratio = float(df[col].isna().mean()) if len(df) else 0.0
        if miss_ratio > max_miss_ratio:
            df = df.drop(columns=[col])
            log["dropped_columns_high_missing"].append({"column": col, "missing_ratio": round(miss_ratio, 3)})

    # 3. Physical-bounds validation (remove impossible sensor readings only)
    bounds = config.get("physical_validation_bounds", {})
    for col in list(df.columns):
        if not pd.api.types.is_numeric_dtype(df[col]):
            continue
        b = _match_physical_bound(col, bounds)
        if not b:
            continue
        vals = pd.to_numeric(df[col], errors="coerce")
        invalid_mask = vals.notna() & ((vals < b["min"]) | (vals > b["max"]))
        n_invalid = int(invalid_mask.sum())
        if n_invalid > 0:
            df = df.loc[~invalid_mask]
            log["invalid_readings_removed"][col] = n_invalid

    # 4. Drop rows missing primary target labels (never fabricate target values!)
    target_cols = [
        normalize_column_name(c)
        for c in (dataset_meta.get("target_columns") or [])
        if normalize_column_name(c) in df.columns
    ]
    if miss_cfg.get("drop_row_if_target_missing", True) and target_cols:
        before = len(df)
        # Keep rows that have at least one valid target column (critical for NASA metadata where
        # Capacity is present on discharge cycles and Re/Rct on impedance cycles)
        df = df.dropna(subset=target_cols, how="all")
        log["target_missing_rows_dropped"] = int(before - len(df))

    df = df.reset_index(drop=True)
    log["rows_clean"] = int(len(df))

    if len(df) < 5:
        raise ValueError(f"Insufficient valid rows ({len(df)}) after cleaning to create train/test splits.")

    # 5. Leakage-safe train/test split
    test_size = float(config.get("test_size", 0.2))
    seed = int(config.get("random_seed", 42))

    if group_col and df[group_col].dropna().nunique() >= 2:
        groups = df[group_col].astype(str)
        splitter = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
        train_idx, test_idx = next(splitter.split(df, groups=groups))
        train_df = df.iloc[train_idx].copy()
        test_df = df.iloc[test_idx].copy()
        log["split_method"] = f"GroupShuffleSplit by '{group_col}'"
        log["train_groups"] = sorted(train_df[group_col].astype(str).unique().tolist())
        log["test_groups"] = sorted(test_df[group_col].astype(str).unique().tolist())
    elif cycle_col:
        ordered = df.sort_values(by=cycle_col, kind="mergesort").reset_index(drop=True)
        cutoff = int(len(ordered) * (1.0 - test_size))
        train_df = ordered.iloc[:cutoff].copy()
        test_df = ordered.iloc[cutoff:].copy()
        log["split_method"] = f"Chronological split by '{cycle_col}' (single/missing battery_id)"
    else:
        stratify_col = None
        for tc in target_cols:
            if not pd.api.types.is_numeric_dtype(df[tc]) or df[tc].nunique(dropna=True) <= 10:
                vc = df[tc].value_counts(dropna=True)
                if len(vc) >= 2 and int(vc.min()) >= 2:
                    stratify_col = tc
                    break
        if stratify_col:
            train_df, test_df = train_test_split(
                df,
                test_size=test_size,
                random_state=seed,
                stratify=df[stratify_col],
            )
            log["split_method"] = f"Stratified split on '{stratify_col}'"
        else:
            train_df, test_df = train_test_split(df, test_size=test_size, random_state=seed)
            log["split_method"] = "Random reproducible split (no battery_id or cycle column)"

    # 6. Impute non-target feature columns ONLY using statistics fit on train_df
    for col in df.columns:
        if col in target_cols or col == group_col:
            continue
        if train_df[col].isna().any() or test_df[col].isna().any():
            if pd.api.types.is_numeric_dtype(train_df[col]):
                fill_val = train_df[col].median()
                if pd.notna(fill_val):
                    train_df[col] = train_df[col].fillna(fill_val)
                    test_df[col] = test_df[col].fillna(fill_val)
                    log["imputation_values_fit_on_train"][col] = {"strategy": "median", "value": float(fill_val)}
            else:
                mode_vals = train_df[col].mode(dropna=True)
                if len(mode_vals) > 0:
                    fill_val = str(mode_vals.iloc[0])
                    train_df[col] = train_df[col].fillna(fill_val)
                    test_df[col] = test_df[col].fillna(fill_val)
                    log["imputation_values_fit_on_train"][col] = {"strategy": "mode", "value": fill_val}

    log["rows_train"] = int(len(train_df))
    log["rows_test"] = int(len(test_df))
    return df, train_df.reset_index(drop=True), test_df.reset_index(drop=True), log
