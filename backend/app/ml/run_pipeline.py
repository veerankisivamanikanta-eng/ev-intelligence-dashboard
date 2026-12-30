"""
CLI runner for the EV Intelligence real battery dataset preprocessing pipeline.

Usage (Windows PowerShell from backend/):
    .\.venv\Scripts\python.exe -m app.ml.run_pipeline

Honesty guarantee:
- Only processes real raw dataset files found under `datasets/raw/<dataset_id>/`.
- Missing datasets are recorded explicitly with status `awaiting_raw_data`.
- Never invents rows, measurements, labels, or EDA reports.
"""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.ml.data_loader import discover_raw_files, load_dataset_primary_frame
from app.ml.eda import compute_eda_report, generate_eda_figures
from app.ml.preprocessing import preprocess_and_split

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASETS_DIR = PROJECT_ROOT / "datasets"
REGISTRY_PATH = DATASETS_DIR / "configs" / "datasets_registry.json"
CONFIG_PATH = DATASETS_DIR / "configs" / "preprocessing_config.json"
PROCESSED_DIR = DATASETS_DIR / "processed"
SPLITS_DIR = DATASETS_DIR / "splits"
REPORTS_DIR = DATASETS_DIR / "reports"
FIGURES_DIR = REPORTS_DIR / "figures"


def _file_sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def run_pipeline() -> dict[str, Any]:
    registry = load_json(REGISTRY_PATH)
    config = load_json(CONFIG_PATH)

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    SPLITS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    run_timestamp = datetime.now(timezone.utc).isoformat()
    results: list[dict[str, Any]] = []

    for meta in registry["datasets"]:
        ds_id = meta["id"]
        raw_dir = PROJECT_ROOT / meta["local_raw_dir"]
        discovered = discover_raw_files(raw_dir)

        entry: dict[str, Any] = {
            "id": ds_id,
            "name": meta["name"],
            "raw_files_found": len(discovered),
            "status": "awaiting_raw_data",
            "processed_at": None,
            "error": None,
            "rows_raw": None,
            "rows_clean": None,
            "rows_train": None,
            "rows_test": None,
            "split_method": None,
            "report_file": None,
            "figures": [],
        }

        if not discovered:
            print(f"[AWAITING_RAW_DATA] {ds_id}: no files in {raw_dir}")
            results.append(entry)
            continue

        try:
            print(f"[PROCESSING] {ds_id}: found {len(discovered)} file(s)...")
            df_raw, file_meta = load_dataset_primary_frame(ds_id, raw_dir)

            eda_raw = compute_eda_report(
                dataset_id=ds_id,
                df=df_raw,
                group_column=meta.get("group_column"),
                cycle_column=meta.get("cycle_column"),
            )

            clean_df, train_df, test_df, prep_log = preprocess_and_split(df_raw, meta, config)

            # Save processed & split files (ignored by Git via .gitignore)
            clean_path = PROCESSED_DIR / f"{ds_id}_clean.csv"
            train_path = SPLITS_DIR / f"{ds_id}_train.csv"
            test_path = SPLITS_DIR / f"{ds_id}_test.csv"
            clean_df.to_csv(clean_path, index=False)
            train_df.to_csv(train_path, index=False)
            test_df.to_csv(test_path, index=False)

            figures: list[str] = []
            if config.get("eda", {}).get("generate_plots", True):
                figures = generate_eda_figures(
                    dataset_id=ds_id,
                    df=clean_df,
                    figures_dir=FIGURES_DIR,
                    max_hist_columns=int(config["eda"].get("max_hist_columns", 6)),
                    dpi=int(config["eda"].get("figure_dpi", 130)),
                )

            report = {
                "dataset_id": ds_id,
                "name": meta["name"],
                "data_nature": meta["data_nature"],
                "historical_data_flag": True,
                "simulated_replay_label": "Any dashboard playback of this dataset is Simulated Replay, not live EV telemetry.",
                "source_url": meta["source_url"],
                "processed_at": run_timestamp,
                "config_version": config.get("config_version"),
                "config_hash": _file_sha256(CONFIG_PATH),
                "discovered_files": file_meta,
                "eda_raw": eda_raw,
                "preprocessing_log": prep_log,
                "output_files": {
                    "clean_csv": str(clean_path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
                    "train_csv": str(train_path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
                    "test_csv": str(test_path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
                    "figures": figures,
                },
            }

            report_path = REPORTS_DIR / f"{ds_id}_eda.json"
            report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

            entry.update(
                {
                    "status": "processed",
                    "processed_at": run_timestamp,
                    "rows_raw": prep_log["rows_raw"],
                    "rows_clean": prep_log["rows_clean"],
                    "rows_train": prep_log["rows_train"],
                    "rows_test": prep_log["rows_test"],
                    "split_method": prep_log["split_method"],
                    "report_file": str(report_path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
                    "figures": figures,
                }
            )
            print(
                f"[PROCESSED] {ds_id}: raw={prep_log['rows_raw']} clean={prep_log['rows_clean']} "
                f"train={prep_log['rows_train']} test={prep_log['rows_test']} ({prep_log['split_method']})"
            )
        except Exception as exc:
            entry["status"] = "error"
            entry["error"] = f"{exc.__class__.__name__}: {exc}"
            print(f"[ERROR] {ds_id}: {entry['error']}")

        results.append(entry)

    status_payload = {
        "pipeline_version": "1.0.0",
        "config_version": config.get("config_version"),
        "config_hash": _file_sha256(CONFIG_PATH),
        "last_run_at": run_timestamp,
        "summary": {
            "total_registered": len(results),
            "processed_count": sum(1 for r in results if r["status"] == "processed"),
            "awaiting_raw_data_count": sum(1 for r in results if r["status"] == "awaiting_raw_data"),
            "error_count": sum(1 for r in results if r["status"] == "error"),
            "total_clean_rows": sum(r["rows_clean"] or 0 for r in results),
        },
        "datasets": results,
    }

    status_path = REPORTS_DIR / "pipeline_status.json"
    status_path.write_text(json.dumps(status_payload, indent=2), encoding="utf-8")
    print(f"STATUS_SAVED: {status_path}")
    return status_payload


if __name__ == "__main__":
    run_pipeline()
