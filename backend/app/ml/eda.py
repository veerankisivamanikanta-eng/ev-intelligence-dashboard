"""
Exploratory Data Analysis (EDA) and visualization generator for real battery datasets.

Only operates on real loaded DataFrames — never generates placeholder charts or invented statistics.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd


def _safe_float(value: Any) -> float | None:
    try:
        f = float(value)
        if np.isnan(f) or np.isinf(f):
            return None
        return round(f, 6)
    except (TypeError, ValueError):
        return None


def compute_eda_report(
    dataset_id: str,
    df: pd.DataFrame,
    group_column: str | None = None,
    cycle_column: str | None = None,
) -> dict[str, Any]:
    """Inspect real columns, dtypes, missing values, duplicates, and numeric distributions."""
    row_count, col_count = df.shape
    duplicate_count = int(df.duplicated().sum())

    columns_info: list[dict[str, Any]] = []
    numeric_summary: dict[str, dict[str, Any]] = {}
    categorical_summary: dict[str, dict[str, Any]] = {}

    for col in df.columns:
        series = df[col]
        missing = int(series.isna().sum())
        missing_pct = round((missing / row_count) * 100.0, 2) if row_count else 0.0
        n_unique = int(series.nunique(dropna=True))

        columns_info.append(
            {
                "name": str(col),
                "dtype": str(series.dtype),
                "missing_count": missing,
                "missing_pct": missing_pct,
                "unique_count": n_unique,
            }
        )

        if pd.api.types.is_numeric_dtype(series):
            clean = pd.to_numeric(series, errors="coerce").dropna()
            if len(clean) > 0:
                numeric_summary[str(col)] = {
                    "count": int(len(clean)),
                    "mean": _safe_float(clean.mean()),
                    "std": _safe_float(clean.std()),
                    "min": _safe_float(clean.min()),
                    "p25": _safe_float(clean.quantile(0.25)),
                    "median": _safe_float(clean.median()),
                    "p75": _safe_float(clean.quantile(0.75)),
                    "max": _safe_float(clean.max()),
                    "negative_count": int((clean < 0).sum()),
                }
        else:
            top_counts = series.astype(str).replace("nan", np.nan).dropna().value_counts().head(8)
            categorical_summary[str(col)] = {
                "unique_count": n_unique,
                "top_values": {str(k): int(v) for k, v in top_counts.items()},
            }

    group_info: dict[str, Any] | None = None
    if group_column and group_column in df.columns:
        counts = df[group_column].dropna().astype(str).value_counts()
        group_info = {
            "column": group_column,
            "unique_groups": int(len(counts)),
            "group_counts_sample": {str(k): int(v) for k, v in counts.head(15).items()},
        }

    cycle_info: dict[str, Any] | None = None
    if cycle_column and cycle_column in df.columns:
        cyc = pd.to_numeric(df[cycle_column], errors="coerce").dropna()
        if len(cyc) > 0:
            cycle_info = {
                "column": cycle_column,
                "min": _safe_float(cyc.min()),
                "max": _safe_float(cyc.max()),
                "unique_cycles": int(cyc.nunique()),
            }

    return {
        "dataset_id": dataset_id,
        "row_count": int(row_count),
        "column_count": int(col_count),
        "duplicate_rows": duplicate_count,
        "duplicate_pct": round((duplicate_count / row_count) * 100.0, 2) if row_count else 0.0,
        "total_missing_cells": int(df.isna().sum().sum()),
        "columns": columns_info,
        "numeric_summary": numeric_summary,
        "categorical_summary": categorical_summary,
        "group_distribution": group_info,
        "cycle_range": cycle_info,
    }


def generate_eda_figures(
    dataset_id: str,
    df: pd.DataFrame,
    figures_dir: Path,
    max_hist_columns: int = 6,
    dpi: int = 130,
) -> list[str]:
    """Generate real matplotlib PNG figures for an ingested dataset."""
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    figures_dir.mkdir(parents=True, exist_ok=True)
    saved: list[str] = []

    plt.style.use("dark_background")

    # 1. Missing values bar chart (only if any missing values exist)
    missing = df.isna().sum()
    missing_cols = missing[missing > 0].sort_values(ascending=False).head(15)
    if len(missing_cols) > 0:
        fig, ax = plt.subplots(figsize=(9, 4.5))
        missing_cols.plot(kind="bar", color="#22d3ee", ax=ax)
        ax.set_title(f"{dataset_id} — Missing Values by Column (Historical Data)")
        ax.set_ylabel("Missing Row Count")
        ax.tick_params(axis="x", rotation=40)
        fig.tight_layout()
        out = figures_dir / f"{dataset_id}_missing_values.png"
        fig.savefig(out, dpi=dpi)
        plt.close(fig)
        saved.append(out.name)

    # 2. Numeric distributions histogram grid
    num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])][:max_hist_columns]
    if num_cols:
        n = len(num_cols)
        cols = min(3, n)
        rows = int(np.ceil(n / cols))
        fig, axes = plt.subplots(rows, cols, figsize=(4.2 * cols, 3.2 * rows))
        axes_arr = np.atleast_1d(axes).flatten()
        for ax, col in zip(axes_arr, num_cols):
            vals = pd.to_numeric(df[col], errors="coerce").dropna()
            ax.hist(vals, bins=30, color="#3b82f6", alpha=0.85, edgecolor="#0f172a")
            ax.set_title(str(col), fontsize=10)
            ax.grid(alpha=0.2)
        for ax in axes_arr[n:]:
            ax.axis("off")
        fig.suptitle(f"{dataset_id} — Numeric Feature Distributions", fontsize=12)
        fig.tight_layout()
        out = figures_dir / f"{dataset_id}_distributions.png"
        fig.savefig(out, dpi=dpi)
        plt.close(fig)
        saved.append(out.name)

    # 3. Correlation heatmap when >= 2 numeric columns exist
    if len(num_cols) >= 2:
        corr = df[num_cols].apply(pd.to_numeric, errors="coerce").corr()
        fig, ax = plt.subplots(figsize=(6.8, 5.4))
        im = ax.imshow(corr.values, cmap="coolwarm", vmin=-1, vmax=1)
        ax.set_xticks(range(len(corr.columns)))
        ax.set_xticklabels(corr.columns, rotation=40, ha="right", fontsize=8)
        ax.set_yticks(range(len(corr.index)))
        ax.set_yticklabels(corr.index, fontsize=8)
        fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
        ax.set_title(f"{dataset_id} — Feature Correlation Matrix")
        fig.tight_layout()
        out = figures_dir / f"{dataset_id}_correlation.png"
        fig.savefig(out, dpi=dpi)
        plt.close(fig)
        saved.append(out.name)

    return saved
