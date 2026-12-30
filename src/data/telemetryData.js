/**
 * DEMONSTRATION DATA ONLY — NOT LIVE VEHICLE TELEMETRY
 * Replace these exports with backend API responses once the server is integrated.
 */

export const OVERVIEW_KPIS = {
  soc: {
    value: 78.4,
    unit: '%',
    delta: '+4.2%',
    trend: 'up',
    status: 'normal',
    description: 'Active balanced charging (sample)',
    rangeEstimateKm: 342,
  },
  soh: {
    value: 93.2,
    unit: '%',
    delta: '-0.3%',
    trend: 'stable',
    status: 'normal',
    description: 'Estimated pack health vs nominal',
    cyclesCompleted: 418,
  },
  temperature: {
    valueC: 31.4,
    unit: '°C',
    delta: '+1.8°C',
    trend: 'stable',
    status: 'normal',
    description: 'Optimal thermal window (20–38°C)',
    spreadC: 2.1,
  },
  voltage: {
    value: 392.6,
    unit: 'V',
    delta: '108.4 A',
    trend: 'up',
    status: 'normal',
    description: '400V pack nominal bus reading',
    powerKw: 42.6,
  },
  rul: {
    value: 1184,
    unit: 'cycles',
    delta: '≈ 5.8 yrs',
    trend: 'stable',
    status: 'normal',
    description: 'Illustrative remaining useful life',
    confidence: 'Sample estimate',
  },
  cybersecurity: {
    value: 'Protected',
    score: 94,
    unit: '/100',
    delta: '2 sample alerts',
    trend: 'warning',
    status: 'warning',
    description: 'CAN & telemetry integrity monitor',
  },
}

export const BATTERY_MODULES = Array.from({ length: 16 }, (_, idx) => {
  const num = idx + 1
  const voltageBase = 24.5 + ((idx * 7) % 11) * 0.04 - 0.16
  const tempBase = 29.8 + ((idx * 5) % 9) * 0.38
  const socBase = 76.8 + ((idx * 3) % 7) * 0.55
  const status = tempBase > 32.5 ? 'warning' : 'normal'
  return {
    id: `MOD-${String(num).padStart(2, '0')}`,
    label: `Module ${num}`,
    zone: idx < 4 ? 'Front-Left' : idx < 8 ? 'Front-Right' : idx < 12 ? 'Rear-Left' : 'Rear-Right',
    voltage: Number(voltageBase.toFixed(2)),
    current: Number((108.4 + ((idx % 4) - 1.5) * 0.6).toFixed(1)),
    temperatureC: Number(tempBase.toFixed(1)),
    soc: Number(socBase.toFixed(1)),
    soh: Number((92.4 + ((idx * 11) % 6) * 0.3).toFixed(1)),
    internalResistance: Number((1.42 + ((idx * 3) % 5) * 0.06).toFixed(2)),
    status,
    balanceState: status === 'warning' ? 'Active Cooling' : 'Balanced',
  }
})

export const TIME_RANGE_OPTIONS = [
  { id: '1h', label: 'Last hour' },
  { id: '24h', label: 'Last 24 hours' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
]

export const TELEMETRY_BY_RANGE = {
  '1h': [
    { time: '14:00', soc: 69.2, soh: 93.2, tempC: 29.6, voltage: 388.4, current: 96.2, powerKw: 37.4 },
    { time: '14:06', soc: 70.3, soh: 93.2, tempC: 29.9, voltage: 389.1, current: 102.5, powerKw: 39.9 },
    { time: '14:12', soc: 71.5, soh: 93.2, tempC: 30.2, voltage: 389.8, current: 105.0, powerKw: 40.9 },
    { time: '14:18', soc: 72.7, soh: 93.2, tempC: 30.5, voltage: 390.3, current: 107.8, powerKw: 42.1 },
    { time: '14:24', soc: 73.9, soh: 93.2, tempC: 30.8, voltage: 390.9, current: 108.1, powerKw: 42.3 },
    { time: '14:30', soc: 75.0, soh: 93.2, tempC: 31.1, voltage: 391.4, current: 109.2, powerKw: 42.7 },
    { time: '14:36', soc: 76.1, soh: 93.2, tempC: 31.3, voltage: 391.8, current: 108.6, powerKw: 42.5 },
    { time: '14:42', soc: 77.0, soh: 93.2, tempC: 31.5, voltage: 392.1, current: 107.9, powerKw: 42.3 },
    { time: '14:48', soc: 77.8, soh: 93.2, tempC: 31.4, voltage: 392.4, current: 108.2, powerKw: 42.5 },
    { time: '14:54', soc: 78.4, soh: 93.2, tempC: 31.4, voltage: 392.6, current: 108.4, powerKw: 42.6 },
  ],
  '24h': [
    { time: '00:00', soc: 84.0, soh: 93.3, tempC: 24.5, voltage: 396.2, current: 4.2, powerKw: 1.7 },
    { time: '02:00', soc: 83.4, soh: 93.3, tempC: 23.8, voltage: 395.9, current: 2.1, powerKw: 0.8 },
    { time: '04:00', soc: 83.1, soh: 93.3, tempC: 23.2, voltage: 395.6, current: 1.8, powerKw: 0.7 },
    { time: '06:00', soc: 82.6, soh: 93.3, tempC: 24.1, voltage: 395.1, current: 6.4, powerKw: 2.5 },
    { time: '08:00', soc: 72.4, soh: 93.2, tempC: 28.9, voltage: 389.0, current: -68.5, powerKw: -26.6 },
    { time: '10:00', soc: 63.8, soh: 93.2, tempC: 31.2, voltage: 384.6, current: -54.2, powerKw: -20.8 },
    { time: '12:00', soc: 56.2, soh: 93.2, tempC: 33.4, voltage: 380.4, current: -39.0, powerKw: -14.8 },
    { time: '14:00', soc: 49.5, soh: 93.2, tempC: 34.1, voltage: 377.2, current: 18.4, powerKw: 6.9 },
    { time: '16:00', soc: 58.6, soh: 93.2, tempC: 33.0, voltage: 382.1, current: 86.2, powerKw: 32.9 },
    { time: '18:00', soc: 66.8, soh: 93.2, tempC: 32.1, voltage: 386.9, current: 94.5, powerKw: 36.6 },
    { time: '20:00', soc: 72.9, soh: 93.2, tempC: 31.6, voltage: 390.1, current: 104.2, powerKw: 40.6 },
    { time: '22:00', soc: 78.4, soh: 93.2, tempC: 31.4, voltage: 392.6, current: 108.4, powerKw: 42.6 },
  ],
  '7d': [
    { time: 'Mon', soc: 64.5, soh: 93.5, tempC: 29.8, voltage: 385.1, current: 42.0, powerKw: 16.2 },
    { time: 'Tue', soc: 71.2, soh: 93.5, tempC: 30.6, voltage: 388.4, current: 54.6, powerKw: 21.2 },
    { time: 'Wed', soc: 58.9, soh: 93.4, tempC: 32.4, voltage: 381.9, current: -32.4, powerKw: -12.4 },
    { time: 'Thu', soc: 80.1, soh: 93.4, tempC: 31.0, voltage: 393.5, current: 78.2, powerKw: 30.8 },
    { time: 'Fri', soc: 67.3, soh: 93.3, tempC: 33.1, voltage: 386.7, current: -48.1, powerKw: -18.6 },
    { time: 'Sat', soc: 84.6, soh: 93.3, tempC: 28.4, voltage: 396.4, current: 24.5, powerKw: 9.7 },
    { time: 'Sun', soc: 78.4, soh: 93.2, tempC: 31.4, voltage: 392.6, current: 108.4, powerKw: 42.6 },
  ],
  '30d': [
    { time: 'Wk 1', soc: 74.2, soh: 94.1, tempC: 28.2, voltage: 390.6, current: 38.4, powerKw: 15.0 },
    { time: 'Wk 2', soc: 69.8, soh: 93.9, tempC: 29.5, voltage: 387.9, current: 51.2, powerKw: 19.9 },
    { time: 'Wk 3', soc: 72.1, soh: 93.7, tempC: 31.8, voltage: 389.2, current: 64.0, powerKw: 24.9 },
    { time: 'Wk 4', soc: 66.5, soh: 93.6, tempC: 32.9, voltage: 386.4, current: 48.8, powerKw: 18.9 },
    { time: 'Wk 5', soc: 81.4, soh: 93.4, tempC: 30.4, voltage: 394.2, current: 72.3, powerKw: 28.5 },
    { time: 'Wk 6', soc: 76.0, soh: 93.3, tempC: 31.1, voltage: 391.4, current: 85.4, powerKw: 33.4 },
    { time: 'Now', soc: 78.4, soh: 93.2, tempC: 31.4, voltage: 392.6, current: 108.4, powerKw: 42.6 },
  ],
}

export const SOH_LONG_TREND = [
  { month: 'Jan', soh: 96.4, baseline: 96.2 },
  { month: 'Feb', soh: 96.1, baseline: 95.9 },
  { month: 'Mar', soh: 95.8, baseline: 95.6 },
  { month: 'Apr', soh: 95.4, baseline: 95.2 },
  { month: 'May', soh: 95.1, baseline: 94.9 },
  { month: 'Jun', soh: 94.8, baseline: 94.6 },
  { month: 'Jul', soh: 94.4, baseline: 94.2 },
  { month: 'Aug', soh: 94.1, baseline: 93.9 },
  { month: 'Sep', soh: 93.8, baseline: 93.6 },
  { month: 'Oct', soh: 93.6, baseline: 93.3 },
  { month: 'Nov', soh: 93.4, baseline: 93.1 },
  { month: 'Dec', soh: 93.2, baseline: 92.9 },
]

export const RECENT_ACTIVITIES = [
  {
    id: 'act-1',
    title: 'Battery monitoring initialized',
    detail: 'Demonstration telemetry workspace loaded for EV-DEMO-78KWH-01.',
    time: '2 mins ago',
    category: 'System',
    severity: 'normal',
  },
  {
    id: 'act-2',
    title: 'Sample anomaly detected',
    detail: 'Elevated CAN frame jitter logged on diagnostic port (mock record).',
    time: '14 mins ago',
    category: 'Cybersecurity',
    severity: 'warning',
  },
  {
    id: 'act-3',
    title: 'Charging session completed',
    detail: 'Prior sample overnight session reached 85% target at 7.4 kW AC.',
    time: '2 hrs ago',
    category: 'Charging',
    severity: 'normal',
  },
  {
    id: 'act-4',
    title: 'Battery health analysis updated',
    detail: 'Illustrative SOH snapshot refreshed to 93.2% with 418 sample cycles.',
    time: '4 hrs ago',
    category: 'Analytics',
    severity: 'info',
  },
  {
    id: 'act-5',
    title: 'Thermal balancing check passed',
    detail: 'Max cell-to-cell delta measured at 2.1°C in demonstration profile.',
    time: '6 hrs ago',
    category: 'Thermal',
    severity: 'normal',
  },
]
