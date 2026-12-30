import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../../hooks/usePreferences'

export function AnimatedNumber({ value, decimals = 0, duration = 750, prefix = '', suffix = '' }) {
  const { preferences } = usePreferences()
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(0)

  const numericTarget = Number(value)
  const isNumeric = !Number.isNaN(numericTarget) && value !== '' && value !== null && value !== undefined

  useEffect(() => {
    if (!isNumeric) return

    if (!preferences.appearance.animations) {
      prevRef.current = numericTarget
      return
    }

    const startVal = prevRef.current
    const startTime = performance.now()
    let rafId = 0

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = startVal + (numericTarget - startVal) * eased
      setDisplay(current)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = numericTarget
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [numericTarget, isNumeric, duration, preferences.appearance.animations])

  if (!isNumeric) {
    return (
      <span>
        {prefix}
        {value}
        {suffix}
      </span>
    )
  }

  const shown = preferences.appearance.animations ? Number(display) : numericTarget

  return (
    <span className="tabular-nums">
      {prefix}
      {shown.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  )
}
