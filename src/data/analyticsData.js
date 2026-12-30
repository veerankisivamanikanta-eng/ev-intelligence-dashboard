/**
 * DEMONSTRATION ANALYTICS DATA — FRONTEND ONLY
 */

export const ANALYTICS_PERIODS = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'ytd', label: 'Year to Date' },
]

export const ANALYTICS_BY_PERIOD = {
  '7d': {
    summary: {
      avgSoc: '72.4%',
      avgSoh: '93.3%',
      avgTempC: 30.8,
      totalEnergyKwh: '238.3 kWh',
      chargingCost: '$38.22',
      securityEvents: 14,
      anomalyRate: '1.4%',
      efficiency: '6.1 km/kWh',
    },
    socSohSeries: [
      { label: 'Mon', avgSoc: 68, soh: 93.5 },
      { label: 'Tue', avgSoc: 74, soh: 93.5 },
      { label: 'Wed', avgSoc: 61, soh: 93.4 },
      { label: 'Thu', avgSoc: 79, soh: 93.4 },
      { label: 'Fri', avgSoc: 66, soh: 93.3 },
      { label: 'Sat', avgSoc: 81, soh: 93.3 },
      { label: 'Sun', avgSoc: 78, soh: 93.2 },
    ],
    thermalZones: [
      { zone: '15–25°C', hours: 46 },
      { zone: '25–32°C', hours: 92 },
      { zone: '32–38°C', hours: 26 },
      { zone: '>38°C', hours: 4 },
    ],
    cyberStats: [
      { label: 'Mon', normal: 185, warning: 2, critical: 0 },
      { label: 'Tue', normal: 192, warning: 1, critical: 0 },
      { label: 'Wed', normal: 174, warning: 3, critical: 1 },
      { label: 'Thu', normal: 204, warning: 1, critical: 0 },
      { label: 'Fri', normal: 188, warning: 2, critical: 0 },
      { label: 'Sat', normal: 179, warning: 1, critical: 0 },
      { label: 'Sun', normal: 162, warning: 3, critical: 0 },
    ],
    tableRows: [
      ['Mon', '68.0%', '93.5%', '29.8°C', '38.4 kWh', '$5.76', '2'],
      ['Tue', '74.2%', '93.5%', '30.6°C', '29.2 kWh', '$4.38', '1'],
      ['Wed', '61.5%', '93.4%', '32.4°C', '46.8 kWh', '$9.83', '4'],
      ['Thu', '79.1%', '93.4%', '31.0°C', '22.5 kWh', '$3.15', '1'],
      ['Fri', '66.3%', '93.3%', '33.1°C', '41.0 kWh', '$6.15', '2'],
      ['Sat', '81.0%', '93.3%', '28.4°C', '35.6 kWh', '$4.98', '1'],
      ['Sun', '78.4%', '93.2%', '31.4°C', '24.8 kWh', '$3.97', '3'],
    ],
  },
  '30d': {
    summary: {
      avgSoc: '71.8%',
      avgSoh: '93.6%',
      avgTempC: 30.2,
      totalEnergyKwh: '982.6 kWh',
      chargingCost: '$152.40',
      securityEvents: 49,
      anomalyRate: '1.1%',
      efficiency: '6.2 km/kWh',
    },
    socSohSeries: [
      { label: 'Wk 1', avgSoc: 73, soh: 94.1 },
      { label: 'Wk 2', avgSoc: 69, soh: 93.9 },
      { label: 'Wk 3', avgSoc: 71, soh: 93.7 },
      { label: 'Wk 4', avgSoc: 74, soh: 93.4 },
    ],
    thermalZones: [
      { zone: '15–25°C', hours: 210 },
      { zone: '25–32°C', hours: 382 },
      { zone: '32–38°C', hours: 112 },
      { zone: '>38°C', hours: 16 },
    ],
    cyberStats: [
      { label: 'Wk 1', normal: 1210, warning: 11, critical: 1 },
      { label: 'Wk 2', normal: 1280, warning: 9, critical: 0 },
      { label: 'Wk 3', normal: 1190, warning: 14, critical: 2 },
      { label: 'Wk 4', normal: 1320, warning: 11, critical: 1 },
    ],
    tableRows: [
      ['Week 1', '73.0%', '94.1%', '28.9°C', '244.0 kWh', '$37.80', '12'],
      ['Week 2', '69.4%', '93.9%', '29.8°C', '238.2 kWh', '$36.45', '9'],
      ['Week 3', '71.2%', '93.7%', '31.4°C', '262.1 kWh', '$40.95', '16'],
      ['Week 4', '74.1%', '93.4%', '30.6°C', '238.3 kWh', '$37.20', '12'],
    ],
  },
  '90d': {
    summary: {
      avgSoc: '70.5%',
      avgSoh: '94.2%',
      avgTempC: 29.4,
      totalEnergyKwh: '2,894 kWh',
      chargingCost: '$446.10',
      securityEvents: 132,
      anomalyRate: '0.9%',
      efficiency: '6.0 km/kWh',
    },
    socSohSeries: [
      { label: 'Oct', avgSoc: 68, soh: 94.6 },
      { label: 'Nov', avgSoc: 71, soh: 94.1 },
      { label: 'Dec', avgSoc: 73, soh: 93.2 },
    ],
    thermalZones: [
      { zone: '15–25°C', hours: 720 },
      { zone: '25–32°C', hours: 1090 },
      { zone: '32–38°C', hours: 308 },
      { zone: '>38°C', hours: 42 },
    ],
    cyberStats: [
      { label: 'Oct', normal: 3820, warning: 38, critical: 3 },
      { label: 'Nov', normal: 3910, warning: 42, critical: 2 },
      { label: 'Dec', normal: 4040, warning: 43, critical: 4 },
    ],
    tableRows: [
      ['October', '68.4%', '94.6%', '27.8°C', '942 kWh', '$144.80', '41'],
      ['November', '71.1%', '94.1%', '29.2°C', '969 kWh', '$148.90', '44'],
      ['December', '72.6%', '93.2%', '30.8°C', '983 kWh', '$152.40', '47'],
    ],
  },
  ytd: {
    summary: {
      avgSoc: '71.2%',
      avgSoh: '94.8%',
      avgTempC: 29.1,
      totalEnergyKwh: '11,420 kWh',
      chargingCost: '$1,748.00',
      securityEvents: 486,
      anomalyRate: '0.8%',
      efficiency: '6.1 km/kWh',
    },
    socSohSeries: [
      { label: 'Q1', avgSoc: 70, soh: 96.1 },
      { label: 'Q2', avgSoc: 72, soh: 95.3 },
      { label: 'Q3', avgSoc: 71, soh: 94.4 },
      { label: 'Q4', avgSoc: 72, soh: 93.2 },
    ],
    thermalZones: [
      { zone: '15–25°C', hours: 2810 },
      { zone: '25–32°C', hours: 4460 },
      { zone: '32–38°C', hours: 1290 },
      { zone: '>38°C', hours: 200 },
    ],
    cyberStats: [
      { label: 'Q1', normal: 11200, warning: 108, critical: 6 },
      { label: 'Q2', normal: 11680, warning: 124, critical: 8 },
      { label: 'Q3', normal: 11490, warning: 119, critical: 5 },
      { label: 'Q4', normal: 11770, warning: 123, critical: 9 },
    ],
    tableRows: [
      ['Q1 2026', '70.2%', '96.1%', '26.4°C', '2,780 kWh', '$424.50', '114'],
      ['Q2 2026', '71.8%', '95.3%', '29.8°C', '2,890 kWh', '$442.20', '132'],
      ['Q3 2026', '70.9%', '94.4%', '31.6°C', '2,856 kWh', '$435.20', '124'],
      ['Q4 2026', '72.0%', '93.2%', '29.4°C', '2,894 kWh', '$446.10', '132'],
    ],
  },
}
