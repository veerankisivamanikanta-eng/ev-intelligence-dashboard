# EV Intelligence — Real Battery Datasets & Processing Pipeline

This directory holds **only real recorded historical battery datasets**, reproducible preprocessing configs, and actual EDA outputs. Large raw/processed files are excluded from Git via the root `.gitignore`.

> **Historical Data Notice:** All datasets documented here are historical recorded or benchmark datasets. Any future dashboard playback using test records will be explicitly labelled **Simulated Replay**, not live EV telemetry.

---

## 1. Directory Layout

```text
datasets/
├── raw/                          # Place downloaded Kaggle files here (gitignored)
│   ├── nasa_battery_dataset/
│   ├── nasa_battery_cycle_level/
│   ├── soc_soh_batteries/
│   └── ev_battery_charging/
├── processed/                    # Cleaned CSVs generated from real raw data (gitignored)
├── splits/                       # Leakage-safe train/test CSV splits (gitignored)
├── reports/
│   ├── pipeline_status.json      # Actual status of the last pipeline run
│   ├── <dataset_id>_eda.json     # Real column/dtype/missing/duplicate/stats reports
│   └── figures/                  # Real matplotlib PNG plots (gitignored)
└── configs/
    ├── datasets_registry.json    # Verified Kaggle URLs & task-support matrix
    └── preprocessing_config.json # Reproducible cleaning, bounds & split config
```

---

## 2. Candidate Kaggle Datasets & Task-Support Matrix

| Dataset ID | Kaggle Source | SOC | SOH | RUL | Charging | Leakage-Safe Split Strategy |
|---|---|---|---|---|---|---|
| `nasa_battery_dataset` | [patrickfleith/nasa-battery-dataset](https://www.kaggle.com/datasets/patrickfleith/nasa-battery-dataset) | Conditional (derive via Coulomb counting) | **Supported** | **Supported** | Conditional (raw charge curves only) | `GroupShuffleSplit` by `battery_id` |
| `nasa_battery_cycle_level` | [yashxss/nasa-battery-cycle-level-dataset](https://www.kaggle.com/datasets/yashxss/nasa-battery-cycle-level-dataset) | Not supported | **Supported** | **Supported** | Not supported | `GroupShuffleSplit` by `battery_id` |
| `soc_soh_batteries` | [pythonafroz/state-of-charge-and-state-of-health-of-batteries](https://www.kaggle.com/datasets/pythonafroz/state-of-charge-and-state-of-health-of-batteries) | Conditional (verify raw CSV) | Conditional (verify raw CSV) | Conditional | Not supported | Auto-detect `battery_id`, else chronological cycle split |
| `ev_battery_charging` | [programmer126/ev-battery-charging-dataset](https://www.kaggle.com/datasets/programmer126/ev-battery-charging-dataset) | Conditional (snapshot `%` only) | Not supported | Not supported | **Supported** | Stratified split on duration class |

---

## 3. Download & Place Real Datasets (Manual or Kaggle CLI)

Kaggle requires a Kaggle account to download datasets. Either:

### Option A — Download via Browser & Extract
1. Download each ZIP archive from the Kaggle links above.
2. Extract each archive into its matching folder:
   - `datasets\raw\nasa_battery_dataset\`
   - `datasets\raw\nasa_battery_cycle_level\`
   - `datasets\raw\soc_soh_batteries\`
   - `datasets\raw\ev_battery_charging\`

### Option B — Kaggle CLI (Optional)
```powershell
# Place your kaggle.json token at %USERPROFILE%\.kaggle\kaggle.json
C:\ev-intelligence-dashboard\backend\.venv\Scripts\python.exe -m pip install kaggle

$env:Path += ";C:\ev-intelligence-dashboard\backend\.venv\Scripts"
kaggle datasets download -d patrickfleith/nasa-battery-dataset -p C:\ev-intelligence-dashboard\datasets\raw\nasa_battery_dataset --unzip
kaggle datasets download -d yashxss/nasa-battery-cycle-level-dataset -p C:\ev-intelligence-dashboard\datasets\raw\nasa_battery_cycle_level --unzip
kaggle datasets download -d pythonafroz/state-of-charge-and-state-of-health-of-batteries -p C:\ev-intelligence-dashboard\datasets\raw\soc_soh_batteries --unzip
kaggle datasets download -d programmer126/ev-battery-charging-dataset -p C:\ev-intelligence-dashboard\datasets\raw\ev_battery_charging --unzip
```

---

## 4. Run the Preprocessing & EDA Pipeline (Windows PowerShell)

```powershell
cd C:\ev-intelligence-dashboard\backend
.\.venv\Scripts\python.exe -m app.ml.run_pipeline
```

The pipeline:
- Auto-discovers `.csv`, `.tsv`, `.json`, `.parquet`, and `.mat` files.
- Inspects real columns, dtypes, missing counts, duplicates, and numeric distributions.
- Removes duplicate rows and physically impossible sensor readings.
- Splits train/test cleanly **without leakage** (group-splitting by `battery_id` where present, or chronological cycle split, or stratified split for charging sessions).
- Fits imputers (median / mode) **only on the training split** and applies them to test.
- Generates real `matplotlib` PNG charts in `datasets/reports/figures/`.
- Marks datasets without raw files as `awaiting_raw_data` without fabricating any data.
