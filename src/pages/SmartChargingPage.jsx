import { useCallback, useEffect, useState } from 'react'
import {
  Zap,
  Clock,
  BatteryCharging,
  Sparkles,
  Sliders,
  AlertTriangle,
  Info,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import chargingStationImg from '../assets/charging-station.jpg'
import { PageHeader } from '../components/ui/PageHeader'
import { GlassCard } from '../components/ui/GlassCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ChartCard } from '../components/ui/ChartCard'
import { CustomTooltip } from '../components/ui/CustomTooltip'
import { CHARGING_HISTORY, CHARGING_MODES } from '../data/chargingData'
import { usePreferences } from '../hooks/usePreferences'
import { convertTempValue, formatDurationMinutes, tempUnitSymbol } from '../utils/formatters'
import { cn } from '../utils/cn'
import { authFetch } from '../utils/authService'

const PACK_CAPACITY_KWH = 78

export function SmartChargingPage() {
  const { preferences } = usePreferences()
  const tempUnit = preferences.dashboard.tempUnit
  const unitSym = tempUnitSymbol(tempUnit)

  const [currentSoc, setCurrentSoc] = useState(62)
  const [targetSoc, setTargetSoc] = useState(85)
  const [batteryTempC, setBatteryTempC] = useState(31)
  const [sohPct, setSohPct] = useState(93.2)
  const [selectedModeId, setSelectedModeId] = useState('balanced')
  const [preferredTime, setPreferredTime] = useState('22:00')

  const [rec, setRec] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchRecommendation = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await authFetch('/api/charging/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_soc_pct: currentSoc,
          target_soc_pct: targetSoc,
          battery_temp_c: batteryTempC,
          soh_pct: sohPct,
          pack_capacity_kwh: PACK_CAPACITY_KWH,
          electricity_rate: preferences.dashboard.electricityRate,
          preferred_mode: selectedModeId,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.detail || `Failed to compute recommendation (${res.status}).`)
      }
      setRec(data)
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch'
          ? 'Unable to reach FastAPI smart charging recommendation service.'
          : err?.message || 'Unable to compute charging recommendation.'
      )
    } finally {
      setLoading(false)
    }
  }, [currentSoc, targetSoc, batteryTempC, sohPct, selectedModeId, preferences.dashboard.electricityRate])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecommendation()
    }, 180)
    return () => clearTimeout(timer)
  }, [fetchRecommendation])

  const activeModeLabel =
    rec?.recommended_mode_label ||
    CHARGING_MODES.find((m) => m.id === selectedModeId)?.label ||
    'Balanced Smart'

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Smart Charging"
        subtitle="Backend safety-constrained EV charging recommendation engine factoring SOC, temperature, SOH, and charging mode."
        badgeText="Rule Engine Active"
      />

      <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/8 p-3.5 text-xs text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <p>
          Powered by <code className="font-mono text-cyan-200">POST /api/charging/recommend</code> (deterministic physics &amp; safety rule engine — does <strong>not</strong> claim to be a trained ML model or physically control any EV/charger).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/12 p-3.5 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Charging Visual + Backend Computed KPIs */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-[#071022] xl:col-span-7">
          <img
            src={chargingStationImg}
            alt="Modern EV ultra-fast charging station visual"
            className="h-full min-h-[300px] w-full object-cover opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050c1b] via-[#061026]/45 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <StatusBadge variant={rec?.safety_flags?.some((f) => f.level === 'critical') ? 'critical' : rec?.safety_flags?.length ? 'warning' : 'success'}>
                  {loading
                    ? 'Calculating...'
                    : rec?.safety_flags?.length
                      ? `${rec.safety_flags.length} Safety Constraint(s) Applied`
                      : 'Safe Charging Profile'}
                </StatusBadge>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-50">
                  {activeModeLabel}
                </h2>
                <p className="text-xs text-slate-300">
                  {rec ? `Recommended Max Power: ${rec.recommended_max_power_kw} kW` : 'Connecting to recommendation API...'}
                </p>
              </div>
              <div className="rounded-2xl border border-cyan-400/35 bg-[#061126]/85 px-4 py-2.5 text-right backdrop-blur-md">
                <p className="text-[10px] tracking-wider text-slate-400 uppercase">Current → Target</p>
                <p className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
                  {currentSoc}% → {targetSoc}%
                </p>
              </div>
            </div>

            <div className="mt-4">
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-700">
                <div
                  className="animate-energy-flow h-full rounded-full transition-all duration-500"
                  style={{ width: `${currentSoc}%` }}
                />
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 border-r-2 border-white/90"
                  style={{ left: `${targetSoc}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-300">
                <span>Current: {currentSoc}%</span>
                <span>Target Marker: {targetSoc}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Backend Recommendation KPIs */}
        <GlassCard className="flex flex-col justify-between xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Recommended Charging Summary
                </h3>
                <p className="text-xs text-slate-400">Computed live by FastAPI backend</p>
              </div>
              {loading && <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Zap className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Max Safe Power</span>
                </div>
                <p className="mt-1 font-display text-2xl font-bold text-cyan-300 tabular-nums">
                  {rec ? rec.recommended_max_power_kw : '—'}{' '}
                  <span className="text-xs font-normal text-slate-400">kW</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-blue-400" />
                  <span>Est. Duration</span>
                </div>
                <p className="mt-1 font-display text-2xl font-bold text-slate-50 tabular-nums">
                  {!rec
                    ? '—'
                    : rec.recommended_max_power_kw === 0
                      ? 'Deferred'
                      : rec.estimated_duration_min === 0
                        ? 'Reached'
                        : formatDurationMinutes(rec.estimated_duration_min)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <BatteryCharging className="h-3.5 w-3.5 text-teal-400" />
                  <span>Energy Added</span>
                </div>
                <p className="mt-1 font-display text-xl font-bold text-teal-300 tabular-nums">
                  {rec ? rec.estimated_energy_kwh.toFixed(1) : '—'}{' '}
                  <span className="text-xs font-normal text-slate-400">kWh</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  <span>Est. Cost</span>
                </div>
                <p className="mt-1 font-display text-xl font-bold text-slate-50 tabular-nums">
                  {rec ? `${preferences.dashboard.currencySymbol}${rec.estimated_cost.toFixed(2)}` : '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Thermal Rating</span>
              <StatusBadge variant={rec?.thermal_rating === 'Elevated' ? 'warning' : 'normal'}>
                {rec?.thermal_rating || '—'}
              </StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Recommended Target Cap</span>
              <span className="font-semibold text-cyan-200 tabular-nums">
                {rec ? `${rec.recommended_target_soc_pct}%` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Preferred Start Time</span>
              <span className="font-semibold text-slate-200">{preferredTime}</span>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* Interactive Inputs + Safety Flags & Recommendations */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              Charging Inputs &amp; Safety Constraints
            </h3>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="cur-soc" className="font-medium text-slate-300">Current SOC</label>
                  <span className="font-display font-bold text-cyan-300 tabular-nums">{currentSoc}%</span>
                </div>
                <input
                  id="cur-soc"
                  type="range"
                  min="5"
                  max="95"
                  value={currentSoc}
                  onChange={(e) => setCurrentSoc(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="tgt-soc" className="font-medium text-slate-300">Target SOC</label>
                  <span className="font-display font-bold text-cyan-300 tabular-nums">{targetSoc}%</span>
                </div>
                <input
                  id="tgt-soc"
                  type="range"
                  min="50"
                  max="100"
                  step="5"
                  value={targetSoc}
                  onChange={(e) => setTargetSoc(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="bat-temp" className="font-medium text-slate-300">Battery Temp</label>
                  <span className="font-display font-bold text-blue-300 tabular-nums">
                    {convertTempValue(batteryTempC, tempUnit)}{unitSym}
                  </span>
                </div>
                <input
                  id="bat-temp"
                  type="range"
                  min="-5"
                  max="50"
                  value={batteryTempC}
                  onChange={(e) => setBatteryTempC(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="bat-soh" className="font-medium text-slate-300">Battery SOH</label>
                  <span className="font-display font-bold text-teal-300 tabular-nums">{sohPct}%</span>
                </div>
                <input
                  id="bat-soh"
                  type="range"
                  min="65"
                  max="100"
                  step="0.5"
                  value={sohPct}
                  onChange={(e) => setSohPct(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Preferred Charging Mode</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CHARGING_MODES.map((mode) => {
                  const active = mode.id === selectedModeId
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSelectedModeId(mode.id)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition',
                        active
                          ? 'border-cyan-400/70 bg-cyan-500/14 shadow-[0_0_16px_rgba(6,182,212,0.16)]'
                          : 'border-slate-800 bg-slate-900/55 hover:border-slate-700'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-100">{mode.label}</span>
                        <span className="text-[11px] font-medium text-cyan-300 tabular-nums">{mode.powerKw} kW</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{mode.description}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="pref-time" className="mb-1.5 block text-xs font-medium text-slate-300">
                Preferred Charging Start Time
              </label>
              <input
                id="pref-time"
                type="time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>
        </GlassCard>

        {/* Backend Safety Flags & Recommendations */}
        <GlassCard className="space-y-4 lg:col-span-5">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Safety Constraints &amp; Advice
              </h3>
            </div>

            {rec?.safety_flags?.length > 0 && (
              <div className="mb-3 space-y-2">
                {rec.safety_flags.map((flag) => (
                  <div
                    key={flag.code}
                    className={cn(
                      'flex items-start gap-2 rounded-xl border p-3 text-xs',
                      flag.level === 'critical'
                        ? 'border-rose-500/40 bg-rose-500/12 text-rose-200'
                        : flag.level === 'warning'
                          ? 'border-amber-500/40 bg-amber-500/12 text-amber-200'
                          : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-100'
                    )}
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase">{flag.code}</p>
                      <p className="mt-0.5">{flag.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {(rec?.recommendations || []).map((text, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
                >
                  {text}
                </div>
              ))}
            </div>
          </div>

          {rec && (
            <div className="space-y-2 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
              <div>
                <p className="font-semibold text-slate-300">Assumptions</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {rec.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold text-slate-300">Limitations</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {rec.limitations.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </GlassCard>
      </section>

      {/* Charging History Chart (labelled as sample demonstration history) */}
      <ChartCard
        title="Charging Session History (Sample Demonstration)"
        subtitle="Illustrative history until real ev_battery_charging dataset is ingested"
        height={270}
        rightSlot={<StatusBadge variant="demo" dot={false}>Sample History</StatusBadge>}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={CHARGING_HISTORY} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
            <XAxis dataKey="date" />
            <YAxis yAxisId="kwh" unit=" kWh" />
            <YAxis yAxisId="kw" orientation="right" unit=" kW" />
            <Tooltip content={<CustomTooltip unitMap={{ energyKwh: ' kWh', avgPowerKw: ' kW' }} />} />
            <Legend />
            <Bar yAxisId="kwh" dataKey="energyKwh" name="Energy Delivered" fill="#06b6d4" radius={[6, 6, 0, 0]} />
            <Bar yAxisId="kw" dataKey="avgPowerKw" name="Avg Power" fill="#3b82f6" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}
