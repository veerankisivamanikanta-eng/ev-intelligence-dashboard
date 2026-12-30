/**
 * ILLUSTRATIVE AI PREDICTION DATA — NO TRAINED ML MODEL CONNECTED
 * Values are placeholder demonstrations to showcase the future ML integration UI.
 */

export const SOC_PREDICTION_SERIES = [
  { step: 'T-60m', actual: 56.2, predicted: 56.6, lower: 55.1, upper: 58.1 },
  { step: 'T-45m', actual: 61.4, predicted: 61.1, lower: 59.6, upper: 62.6 },
  { step: 'T-30m', actual: 66.8, predicted: 67.2, lower: 65.8, upper: 68.7 },
  { step: 'T-15m', actual: 72.5, predicted: 72.1, lower: 70.6, upper: 73.6 },
  { step: 'Now', actual: 78.4, predicted: 78.4, lower: 77.2, upper: 79.6 },
  { step: '+15m', actual: null, predicted: 82.9, lower: 81.4, upper: 84.4 },
  { step: '+30m', actual: null, predicted: 86.7, lower: 84.9, upper: 88.5 },
  { step: '+45m', actual: null, predicted: 89.8, lower: 87.6, upper: 92.0 },
  { step: '+60m', actual: null, predicted: 92.1, lower: 89.5, upper: 94.7 },
]

export const SOH_PREDICTION_SERIES = [
  { cycle: 0, observed: 100.0, projected: 100.0 },
  { cycle: 200, observed: 96.8, projected: 96.7 },
  { cycle: 418, observed: 93.2, projected: 93.2 },
  { cycle: 650, observed: null, projected: 89.8 },
  { cycle: 900, observed: null, projected: 86.4 },
  { cycle: 1150, observed: null, projected: 83.2 },
  { cycle: 1400, observed: null, projected: 80.5 },
  { cycle: 1602, observed: null, projected: 78.1 },
]

export const RUL_PROJECTION_SERIES = [
  { horizon: 'Q1 2027', remainingCycles: 1120, eolThreshold: 300 },
  { horizon: 'Q3 2027', remainingCycles: 990, eolThreshold: 300 },
  { horizon: 'Q1 2028', remainingCycles: 860, eolThreshold: 300 },
  { horizon: 'Q3 2028', remainingCycles: 735, eolThreshold: 300 },
  { horizon: 'Q1 2029', remainingCycles: 615, eolThreshold: 300 },
  { horizon: 'Q3 2029', remainingCycles: 495, eolThreshold: 300 },
  { horizon: 'Q1 2030', remainingCycles: 380, eolThreshold: 300 },
  { horizon: 'Q3 2030', remainingCycles: 265, eolThreshold: 300 },
]

export const ILLUSTRATIVE_MODEL_METRICS = [
  {
    id: 'soc-lstm',
    target: 'State of Charge (SOC)',
    modelName: 'Bi-LSTM + Attention (Planned)',
    mae: 1.18,
    rmse: 1.64,
    r2: 0.986,
    unit: '%',
    datasetStatus: 'Planned (Kaggle EV BMS)',
    modelStatus: 'Not Trained — Demo Values',
    architecture: 'Sequence-to-Sequence Recurrent Network',
    inputFeatures: ['Voltage (V)', 'Current (A)', 'Temperature (°C)', 'Cumulative Ah', 'dV/dt'],
    horizon: '60-min ahead',
  },
  {
    id: 'soh-xgb',
    target: 'State of Health (SOH)',
    modelName: 'XGBoost Regressor (Planned)',
    mae: 0.74,
    rmse: 1.09,
    r2: 0.972,
    unit: '%',
    datasetStatus: 'Planned (NASA / Kaggle Aging)',
    modelStatus: 'Not Trained — Demo Values',
    architecture: 'Gradient Boosted Decision Trees',
    inputFeatures: ['Internal Resistance', 'Cycle Count', 'Charge Plateau Time', 'Max Temp Δ'],
    horizon: 'Pack-level cycle snapshot',
  },
  {
    id: 'rul-tcn',
    target: 'Remaining Useful Life (RUL)',
    modelName: 'Temporal ConvNet (Planned)',
    mae: 42.6,
    rmse: 58.3,
    r2: 0.954,
    unit: 'cycles',
    datasetStatus: 'Planned (Degradation Dataset)',
    modelStatus: 'Not Trained — Demo Values',
    architecture: 'Dilated 1D Causal Convolution Network',
    inputFeatures: ['Capacity Fade Rate', 'SOH Slope', 'Thermal Stress Index', 'DoD Histogram'],
    horizon: 'To 80% SOH threshold',
  },
]
