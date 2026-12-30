export function formatTemp(celsius, unit = 'C', decimals = 1) {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return '—'
  if (unit === 'F') {
    const f = (celsius * 9) / 5 + 32
    return `${f.toFixed(decimals)}°F`
  }
  return `${Number(celsius).toFixed(decimals)}°C`
}

export function convertTempValue(celsius, unit = 'C') {
  if (unit === 'F') return Number(((celsius * 9) / 5 + 32).toFixed(1))
  return Number(Number(celsius).toFixed(1))
}

export function tempUnitSymbol(unit = 'C') {
  return unit === 'F' ? '°F' : '°C'
}

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatDurationMinutes(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}
