/**
 * PLANNED REAL-WORLD DATASET CATALOG (KAGGLE / OPEN RESEARCH)
 * Statuses strictly reflect that datasets have NOT yet been uploaded or processed.
 */

export const PLANNED_DATASETS = [
  {
    id: 'ds-soc',
    name: 'EV Battery State of Charge (SOC) Dataset',
    category: 'SOC Estimation',
    source: 'Kaggle (Candidate — pending verification)',
    description:
      'Time-series driving and charging cycle measurements intended for training sequence-based SOC estimation models.',
    illustrativeRecords: '~120,000 rows (illustrative)',
    format: 'CSV / Parquet',
    status: 'Planned — Not Uploaded',
    features: ['timestamp', 'voltage_v', 'current_a', 'temperature_c', 'power_w', 'soc_pct'],
    targetVariable: 'soc_pct',
  },
  {
    id: 'ds-soh',
    name: 'Lithium-Ion Battery State of Health (SOH) Dataset',
    category: 'SOH Analysis',
    source: 'Kaggle / NASA PCoE Reference (Candidate)',
    description:
      'Charge-discharge capacity records across repeated thermal aging profiles to support pack health estimation.',
    illustrativeRecords: '~45,000 rows (illustrative)',
    format: 'CSV / MAT',
    status: 'Planned — Not Uploaded',
    features: ['cycle_index', 'capacity_ah', 'internal_resistance', 'max_temp_c', 'voltage_mean', 'soh_pct'],
    targetVariable: 'soh_pct',
  },
  {
    id: 'ds-rul',
    name: 'Battery Degradation & RUL Dataset',
    category: 'RUL Projection',
    source: 'Kaggle (Candidate — pending verification)',
    description:
      'Multi-cell cycle-life trajectories documenting capacity fade until end-of-life (80% nominal capacity) threshold.',
    illustrativeRecords: '~68,000 rows (illustrative)',
    format: 'CSV',
    status: 'Planned — Not Uploaded',
    features: ['cell_id', 'cycle_num', 'discharge_cap', 'c_rate', 'ambient_temp', 'rul_cycles'],
    targetVariable: 'rul_cycles',
  },
  {
    id: 'ds-charging',
    name: 'EV Smart Charging Sessions Dataset',
    category: 'Charging Optimization',
    source: 'Kaggle (Candidate — pending verification)',
    description:
      'Recorded AC/DC charging session logs including start/end times, energy delivered, peak power, and station types.',
    illustrativeRecords: '~34,500 sessions (illustrative)',
    format: 'CSV',
    status: 'Planned — Not Uploaded',
    features: ['session_id', 'start_time', 'duration_min', 'energy_kwh', 'charger_kw', 'tariff_tier'],
    targetVariable: 'energy_kwh / duration_min',
  },
  {
    id: 'ds-cyber',
    name: 'EV & CAN-Bus Cybersecurity Dataset',
    category: 'Anomaly Detection',
    source: 'Kaggle (Candidate — pending verification)',
    description:
      'Labeled normal and anomalous vehicle network traffic traces (replay, spoofing, DoS, timing drift) for IDS training.',
    illustrativeRecords: '~250,000 frames (illustrative)',
    format: 'CSV / PCAP-derived',
    status: 'Planned — Not Uploaded',
    features: ['timestamp_ms', 'can_id', 'dlc', 'payload_bytes', 'iat_ms', 'attack_label'],
    targetVariable: 'attack_label',
  },
]
