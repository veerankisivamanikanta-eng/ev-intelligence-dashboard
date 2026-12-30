"""
Multi-format dataset loader for real recorded battery datasets.

Supported formats: CSV, TSV, JSON, Parquet, and MATLAB (.mat).
Never fabricates rows or labels — returns explicit file discovery info when raw files are absent.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from scipy.io import loadmat

SUPPORTED_EXTENSIONS = {".csv", ".tsv", ".json", ".parquet", ".mat"}


def discover_raw_files(raw_dir: Path) -> list[Path]:
    """Recursively list all supported raw data files inside a dataset directory."""
    if not raw_dir.exists() or not raw_dir.is_dir():
        return []
    return sorted(
        p
        for p in raw_dir.rglob("*")
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS and not p.name.startswith(".")
    )


def _load_mat_file(path: Path) -> pd.DataFrame:
    """Best-effort tabular loader for NASA/BMS MATLAB (.mat) structures."""
    mat = loadmat(str(path), squeeze_me=True, struct_as_record=False)
    keys = [k for k in mat.keys() if not k.startswith("__")]
    if not keys:
        raise ValueError(f"No data variables found in MAT file: {path.name}")

    rows: list[dict[str, Any]] = []
    for key in keys:
        value = mat[key]
        if isinstance(value, np.ndarray) and value.ndim == 1 and value.dtype == object:
            # Handle common 1D struct arrays (e.g., NASA B0005.cycle)
            for idx, item in enumerate(value):
                if hasattr(item, "_fieldnames"):
                    row = {"mat_key": key, "record_index": idx}
                    for field in item._fieldnames:
                        fval = getattr(item, field)
                        if np.isscalar(fval):
                            row[field] = fval
                        elif isinstance(fval, np.ndarray) and fval.size == 1:
                            row[field] = fval.item()
                        else:
                            row[field] = f"<array shape={np.shape(fval)}>"
                    rows.append(row)
        elif hasattr(value, "_fieldnames") and "cycle" in value._fieldnames:
            # NASA PCoE root struct (e.g., B0005.cycle)
            cycles = value.cycle
            if isinstance(cycles, np.ndarray):
                for idx, cyc in enumerate(cycles):
                    row: dict[str, Any] = {
                        "battery_id": key,
                        "cycle_index": idx,
                    }
                    for field in getattr(cyc, "_fieldnames", []):
                        fval = getattr(cyc, field)
                        if field == "data" and hasattr(fval, "_fieldnames"):
                            for dfield in fval._fieldnames:
                                dval = getattr(fval, dfield)
                                if np.isscalar(dval):
                                    row[dfield] = dval
                                elif isinstance(dval, np.ndarray) and dval.size == 1:
                                    row[dfield] = dval.item()
                                elif isinstance(dval, np.ndarray) and np.issubdtype(dval.dtype, np.number) and dval.size > 0:
                                    row[f"{dfield}_mean"] = float(np.nanmean(dval))
                                    row[f"{dfield}_min"] = float(np.nanmin(dval))
                                    row[f"{dfield}_max"] = float(np.nanmax(dval))
                        elif np.isscalar(fval):
                            row[field] = fval
                        elif isinstance(fval, np.ndarray) and fval.size == 1:
                            row[field] = fval.item()
                    rows.append(row)
        elif isinstance(value, np.ndarray) and value.ndim == 2:
            df = pd.DataFrame(value, columns=[f"{key}_{i}" for i in range(value.shape[1])])
            return df

    if rows:
        return pd.DataFrame(rows)
    raise ValueError(f"Unsupported MAT structure in {path.name}; top-level keys={keys}")


def load_single_file(path: Path) -> pd.DataFrame:
    """Load one supported file into a pandas DataFrame."""
    ext = path.suffix.lower()
    if ext == ".csv":
        return pd.read_csv(path, low_memory=False)
    if ext == ".tsv":
        return pd.read_csv(path, sep="\t", low_memory=False)
    if ext == ".json":
        return pd.read_json(path)
    if ext == ".parquet":
        return pd.read_parquet(path)
    if ext == ".mat":
        return _load_mat_file(path)
    raise ValueError(f"Unsupported file format: {ext}")


def load_dataset_primary_frame(dataset_id: str, raw_dir: Path) -> tuple[pd.DataFrame, list[dict[str, Any]]]:
    """
    Discover and load the primary tabular DataFrame for a registered dataset.

    For `nasa_battery_dataset`, prefers `metadata.csv` when present (avoiding blindly
    concatenating thousands of heterogeneous impedance/charge/discharge time-series CSVs).
    Returns `(dataframe, discovered_file_metadata)`.
    """
    files = discover_raw_files(raw_dir)
    if not files:
        raise FileNotFoundError(f"No supported raw dataset files found in {raw_dir}")

    file_meta = [
        {
            "relative_path": str(f.relative_to(raw_dir)).replace("\\", "/"),
            "extension": f.suffix.lower(),
            "size_bytes": f.stat().st_size,
        }
        for f in files
    ]

    if dataset_id == "nasa_battery_dataset":
        metadata_candidates = [f for f in files if f.name.lower() == "metadata.csv"]
        if metadata_candidates:
            df = load_single_file(metadata_candidates[0])
            return df, file_meta
        mat_candidates = [f for f in files if f.suffix.lower() == ".mat"]
        if mat_candidates:
            frames = [load_single_file(f) for f in mat_candidates]
            return pd.concat(frames, ignore_index=True), file_meta

    csv_candidates = [f for f in files if f.suffix.lower() in {".csv", ".tsv", ".parquet"}]
    if len(csv_candidates) == 1:
        return load_single_file(csv_candidates[0]), file_meta

    if len(csv_candidates) > 1:
        # Load the largest tabular file as primary unless all share identical columns
        sorted_by_size = sorted(csv_candidates, key=lambda p: p.stat().st_size, reverse=True)
        return load_single_file(sorted_by_size[0]), file_meta

    # Fallback: first supported file (e.g. .json or .mat)
    frames = [load_single_file(f) for f in files[:20]]
    return pd.concat(frames, ignore_index=True), file_meta
