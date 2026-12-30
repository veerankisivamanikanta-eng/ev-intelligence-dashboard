/**
 * DEMONSTRATION CHARGING DATA — FRONTEND SIMULATION ONLY
 * Controls do not physically interact with an EV or charger.
 */

export const CHARGING_MODES = [
  {
    id: 'eco',
    label: 'Eco Preservation',
    powerKw: 7.4,
    thermalImpact: 'Low',
    description: 'Gentle AC charging to minimize cell heating and extend cycle life.',
    color: 'teal',
  },
  {
    id: 'balanced',
    label: 'Balanced Smart',
    powerKw: 22.0,
    thermalImpact: 'Moderate',
    description: 'Optimized taper curve balancing turnaround time and pack longevity.',
    color: 'cyan',
  },
  {
    id: 'fast',
    label: 'DC Fast Boost',
    powerKw: 110.0,
    thermalImpact: 'Elevated',
    description: 'High-power DC charging with stepped current taper above 80% SOC.',
    color: 'electric',
  },
  {
    id: 'scheduled',
    label: 'Off-Peak Window',
    powerKw: 11.0,
    thermalImpact: 'Low',
    description: 'Aligns sample charging schedule with lower grid tariff hours.',
    color: 'violet',
  },
]

export const CHARGING_HISTORY = [
  { date: 'Dec 24', energyKwh: 38.4, costUsd: 5.76, avgPowerKw: 11.0, durationMin: 210 },
  { date: 'Dec 25', energyKwh: 29.2, costUsd: 4.38, avgPowerKw: 7.4, durationMin: 236 },
  { date: 'Dec 26', energyKwh: 46.8, costUsd: 9.83, avgPowerKw: 68.5, durationMin: 41 },
  { date: 'Dec 27', energyKwh: 22.5, costUsd: 3.15, avgPowerKw: 7.4, durationMin: 182 },
  { date: 'Dec 28', energyKwh: 41.0, costUsd: 6.15, avgPowerKw: 22.0, durationMin: 112 },
  { date: 'Dec 29', energyKwh: 35.6, costUsd: 4.98, avgPowerKw: 11.0, durationMin: 194 },
  { date: 'Dec 30', energyKwh: 24.8, costUsd: 3.97, avgPowerKw: 42.6, durationMin: 35 },
]

export const CHARGING_RECOMMENDATIONS = [
  {
    id: 'rec-1',
    title: 'Cap Daily Charge at 80–85%',
    impact: '+14% Est. Longevity',
    priority: 'high',
    summary: 'For routine commutes, avoiding repeated 100% saturation reduces cathode stress.',
  },
  {
    id: 'rec-2',
    title: 'Prefer Off-Peak Window (22:00 – 06:00)',
    impact: '−28% Est. Tariff Cost',
    priority: 'medium',
    summary: 'Illustrative time-of-use schedule suggests lower grid load and cooler ambient temps.',
  },
  {
    id: 'rec-3',
    title: 'Limit DC Fast Sessions Below 35°C',
    impact: 'Optimal Thermal Margin',
    priority: 'low',
    summary: 'Pre-conditioning before high-power sessions helps keep cell spread under 2.5°C.',
  },
]
