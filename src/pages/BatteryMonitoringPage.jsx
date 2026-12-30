import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BatteryCharging,
  Thermometer,
  Zap,
  Activity,
  HeartPulse,
  Cpu,
  Play,
  Pause,
  PlusCircle,
  RefreshCw,
  AlertCircle,
  Loader2,
  Info,
  BrainCircuit,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import batteryPackImg from '../assets/battery-pack-bg.jpg'
import { PageHeader } from '../components/ui/PageHeader'
import { FilterPills } from '../components/ui/FilterPills'
import { GlassCard } from '../components/ui/GlassCard'
import { StatCard } from '../components/ui/StatCard'
import { ChartCard } from '../components/ui/ChartCard'
import { CustomTooltip } from '../components/ui/CustomTooltip'
import { StatusBadge } from '../components/ui/StatusBadge'
import { DataTable } from '../components/ui/DataTable'
import { Modal } from '../components/ui/Modal'
import { BATTERY_MODULES } from '../data/telemetryData'
import { usePreferences } from '../hooks/usePreferences'
import { convertTempValue, formatTemp, tempUnitSymbol } from '../utils/formatters'
import { cn } from '../utils/cn'
import { authFetch } from '../utils/authService'

const RANGE_OPTIONS = [
  { id: '1h', label: 'Last hour' },
  { id: '24h', label: 'Last 24 hours' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'all', label: 'All' },
]

function formatChartTime(iso) {
  try {
    const d = new Date(iso)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return iso
  }
}

export function BatteryMonitoringPage() {
  const { preferences } = usePreferences()
  const tempUnit = preferences.dashboard.tempUnit
  const unitSym = tempUnitSymbol(tempUnit)
  const vehicleId = preferences.profile.vehicleId || 'EV-DEMO-78KWH-01'

  const [range, setRange] = useState(
    RANGE_OPTIONS.some((o) => o.id === preferences.dashboard.defaultTimeRange)
      ? preferences.dashboard.defaultTimeRange
      : '24h'
  )
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedModule, setSelectedModule] = useState(null)

  // Clearly labelled Simulated / Historical Replay controls
  const [replayActive, setReplayActive] = useState(false)
  const [stepping, setStepping] = useState(false)
  const stepIndexRef = useRef(0)

  const fetchHistory = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true)
      setError('')
      try {
        const res = await authFetch(
          `/api/battery/history?vehicle_id=${encodeURIComponent(vehicleId)}&range=${encodeURIComponent(range)}&limit=120`
        )
        if (!res.ok) {
          const d = await res.json().catch(() => null)
          throw new Error(d?.detail || `Failed to load battery history (${res.status}).`)
        }
        const data = await res.json()
        setHistoryData(data)
        stepIndexRef.current = Math.max(stepIndexRef.current, data.summary?.total_records || 0)
      } catch (err) {
        setError(
          err?.message === 'Failed to fetch'
            ? 'Unable to reach FastAPI battery monitoring service.'
            : err?.message || 'Unable to load battery telemetry.'
        )
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [vehicleId, range]
  )

  useEffect(() => {
    const t = setTimeout(() => {
      fetchHistory()
    }, 0)
    return () => clearTimeout(t)
  }, [fetchHistory])

  const triggerReplayStep = useCallback(async () => {
    setStepping(true)
    setError('')
    try {
      const idx = stepIndexRef.current
      stepIndexRef.current += 1
      const res = await authFetch(
        `/api/battery/replay/step?vehicle_id=${encodeURIComponent(vehicleId)}&step_index=${idx}`,
        { method: 'POST' }
      )
      if (!res.ok) {
        const d = await res.json().catch(() => null)
        throw new Error(d?.detail || `Replay step failed (${res.status}).`)
      }
      await fetchHistory({ silent: true })
    } catch (err) {
      setReplayActive(false)
      setError(err?.message || 'Failed to record replay reading.')
    } finally {
      setStepping(false)
    }
  }, [vehicleId, fetchHistory])

  useEffect(() => {
    if (!replayActive) return undefined
    const interval = setInterval(() => {
      triggerReplayStep()
    }, 2800)
    return () => clearInterval(interval)
  }, [replayActive, triggerReplayStep])

  const chartSeries = useMemo(() => {
    const rows = historyData?.readings || []
    return rows.map((r) => ({
      time: formatChartTime(r.recorded_at),
      soc: r.soc_pct,
      soh: r.soh_pct,
      voltage: r.voltage_v,
      current: r.current_a,
      powerKw: r.power_kw,
      tempDisplay: convertTempValue(r.temperature_c, tempUnit),
    }))
  }, [historyData, tempUnit])

  const latest = historyData?.latest || null
  const isCharging = latest ? latest.charging_status === 'charging' : false
  const hasSimulated = historyData?.data_sources_present?.includes('simulated_replay')
  const hasHistorical = historyData?.data_sources_present?.includes('historical_replay')

  const parameterSummary = latest
    ? [
        {
          id: 'p-1',
          parameter: 'State of Charge (SOC)',
          current: latest.soc_pct !== null ? `${latest.soc_pct}%` : '—',
          range: '20% – 90% target',
          status: latest.soc_pct !== null && latest.soc_pct < 20 ? 'warning' : 'normal',
          note:
            latest.predicted_soc_pct !== null
              ? `ML Est: ${latest.predicted_soc_pct}%`
              : 'SOC ML model not trained yet',
        },
        {
          id: 'p-2',
          parameter: 'State of Health (SOH)',
          current: latest.soh_pct !== null ? `${latest.soh_pct}%` : '—',
          range: '≥ 80% optimal',
          status: latest.soh_pct !== null && latest.soh_pct < 85 ? 'warning' : 'normal',
          note:
            latest.predicted_soh_pct !== null
              ? `ML Est: ${latest.predicted_soh_pct}%`
              : 'SOH ML model not trained yet',
        },
        {
          id: 'p-3',
          parameter: 'Pack Voltage',
          current: `${latest.voltage_v} V`,
          range: '320 – 420 V (400V nom.)',
          status: latest.voltage_v < 250 ? 'warning' : 'normal',
          note: `Source: ${latest.data_source}`,
        },
        {
          id: 'p-4',
          parameter: 'Pack Current',
          current: `${latest.current_a} A`,
          range: '-500 to +500 A',
          status: 'normal',
          note: latest.charging_status,
        },
        {
          id: 'p-5',
          parameter: 'Mean Temperature',
          current: formatTemp(latest.temperature_c, tempUnit),
          range: tempUnit === 'F' ? '41–97°F' : '5–36°C',
          status: latest.health_indicator === 'optimal' ? 'normal' : 'warning',
          note: `Health indicator: ${latest.health_indicator}`,
        },
        {
          id: 'p-6',
          parameter: 'Instant Power',
          current: `${latest.power_kw} kW`,
          range: 'Server-computed V × I',
          status: 'normal',
          note: latest.charging_status,
        },
      ]
    : []

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Battery Monitoring"
        subtitle="PostgreSQL-backed battery telemetry history, health indicators, and clearly labelled Simulated / Historical Replay mode."
        badgeText={
          hasHistorical
            ? 'Historical Replay'
            : hasSimulated
              ? 'Simulated Replay — Not Live EV'
              : 'PostgreSQL Connected'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterPills
              options={RANGE_OPTIONS}
              value={range}
              onChange={setRange}
              ariaLabel="Select battery monitoring time range"
            />
            <button
              type="button"
              onClick={triggerReplayStep}
              disabled={stepping}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-60"
            >
              <PlusCircle className="h-3.5 w-3.5 text-cyan-400" />
              <span>Record Replay Point</span>
            </button>
            <button
              type="button"
              onClick={() => setReplayActive((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition',
                replayActive
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110'
              )}
            >
              {replayActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{replayActive ? 'Pause Replay' : 'Start Simulated Replay'}</span>
            </button>
          </div>
        }
      />

      {/* Explicit Replay / No-Live-Vehicle Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/8 px-4 py-3 text-xs text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <p>
          <strong>Not Live Vehicle Connectivity:</strong> Readings displayed here are persisted in PostgreSQL via <code className="font-mono text-cyan-200">/api/battery/*</code>. When no real vehicle stream or historical CSV is loaded, <strong>Simulated Replay</strong> generates clearly labelled synthetic demonstration records for live-style monitoring previews.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/12 p-4 text-xs text-rose-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchHistory()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-400/40 px-2.5 py-1 text-[11px] hover:bg-rose-500/20"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !historyData && (
        <GlassCard className="flex items-center justify-center gap-3 py-14 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          <span>Loading timestamped battery readings from PostgreSQL...</span>
        </GlassCard>
      )}

      {/* Empty State */}
      {!loading && historyData && !historyData.has_data && (
        <GlassCard className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/12 text-cyan-300">
            <BatteryCharging className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-slate-100">
            No Battery Readings Stored Yet
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
            PostgreSQL currently has 0 readings for <code className="font-mono text-cyan-300">{vehicleId}</code> in this time window. Record a reading or start <strong>Simulated Replay</strong> to populate timestamped records in real time.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={triggerReplayStep}
              disabled={stepping}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/50"
            >
              <PlusCircle className="h-4 w-4 text-cyan-400" />
              <span>Record 1 Replay Point</span>
            </button>
            <button
              type="button"
              onClick={() => setReplayActive(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
            >
              <Play className="h-4 w-4" />
              <span>Start Simulated Replay</span>
            </button>
          </div>
        </GlassCard>
      )}

      {/* Live Populated Dashboard */}
      {latest && (
        <>
          {/* Visual Hardware Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-[#071022]">
            <img
              src={batteryPackImg}
              alt="EV lithium-ion battery module array illustration"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060f23]/95 via-[#061026]/82 to-[#061026]/65"
            />
            <div className="relative z-10 grid grid-cols-1 gap-5 p-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge variant={isCharging ? 'success' : latest.charging_status === 'discharging' ? 'info' : 'demo'}>
                    {latest.charging_status.toUpperCase()}
                  </StatusBadge>
                  <StatusBadge variant={latest.health_indicator === 'optimal' ? 'success' : latest.health_indicator === 'warning' ? 'warning' : 'critical'}>
                    Health: {latest.health_indicator.toUpperCase()}
                  </StatusBadge>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-slate-50">
                  {vehicleId} — {historyData.summary.total_records} Stored Reading(s)
                </h2>
                <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
                  Source: <span className="font-mono text-cyan-300">{latest.data_source}</span> • Last timestamp: {formatChartTime(latest.recorded_at)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
                <div className="rounded-xl border border-slate-700/70 bg-[#071229]/80 p-3 backdrop-blur-md">
                  <p className="text-[11px] text-slate-400">Pack SOC</p>
                  <p className="font-display text-xl font-bold text-cyan-300 tabular-nums">
                    {latest.soc_pct !== null ? `${latest.soc_pct}%` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-700/70 bg-[#071229]/80 p-3 backdrop-blur-md">
                  <p className="text-[11px] text-slate-400">Voltage</p>
                  <p className="font-display text-xl font-bold text-blue-300 tabular-nums">
                    {latest.voltage_v} V
                  </p>
                </div>
                <div className="rounded-xl border border-slate-700/70 bg-[#071229]/80 p-3 backdrop-blur-md">
                  <p className="text-[11px] text-slate-400">Current</p>
                  <p className="font-display text-xl font-bold text-teal-300 tabular-nums">
                    {latest.current_a} A
                  </p>
                </div>
                <div className="rounded-xl border border-slate-700/70 bg-[#071229]/80 p-3 backdrop-blur-md">
                  <p className="text-[11px] text-slate-400">Mean Temp</p>
                  <p className="font-display text-xl font-bold text-slate-100 tabular-nums">
                    {formatTemp(latest.temperature_c, tempUnit)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Row */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="State of Charge"
              icon={BatteryCharging}
              value={latest.soc_pct ?? '—'}
              decimals={1}
              unit={latest.soc_pct !== null ? '%' : ''}
              progress={latest.soc_pct ?? undefined}
              description={latest.predicted_soc_pct !== null ? `ML Est: ${latest.predicted_soc_pct}%` : `Source: ${latest.data_source}`}
              accent="cyan"
            />
            <StatCard
              title="State of Health"
              icon={HeartPulse}
              value={latest.soh_pct ?? '—'}
              decimals={1}
              unit={latest.soh_pct !== null ? '%' : ''}
              progress={latest.soh_pct ?? undefined}
              description={latest.predicted_soh_pct !== null ? `ML Est: ${latest.predicted_soh_pct}%` : 'SOC/SOH ML pending datasets'}
              accent="teal"
            />
            <StatCard
              title="Pack Power Flow"
              icon={Zap}
              value={latest.power_kw}
              decimals={2}
              unit="kW"
              delta={latest.charging_status}
              description="Server-computed V × I"
              accent="electric"
            />
            <StatCard
              title="Thermal Reading"
              icon={Thermometer}
              value={convertTempValue(latest.temperature_c, tempUnit)}
              decimals={1}
              unit={unitSym}
              status={latest.health_indicator === 'optimal' ? 'normal' : latest.health_indicator === 'warning' ? 'warning' : 'critical'}
              delta={latest.health_indicator}
              description={`Window avg: ${historyData.summary.avg_temperature_c !== null ? formatTemp(historyData.summary.avg_temperature_c, tempUnit) : '—'}`}
              accent={latest.health_indicator === 'optimal' ? 'emerald' : 'amber'}
            />
          </section>

          {/* ML Prediction Integration Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <BrainCircuit className="h-4 w-4 text-violet-400" />
              <span>
                Trained ML Integration: SOC <strong className="text-slate-100">{historyData.ml_models?.soc_status}</strong> • SOH <strong className="text-slate-100">{historyData.ml_models?.soh_status}</strong>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {historyData.ml_models?.trained_count > 0
                ? 'Live inference attached to stored readings'
                : 'No fake ML predictions attached until Kaggle models are trained'}
            </span>
          </div>

          {/* Graphs from Real PostgreSQL History */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard title="SOC & SOH History" subtitle={`${historyData.summary.total_records} persisted record(s) (${range})`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bmSocGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="time" />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip content={<CustomTooltip unitMap={{ soc: '%', soh: '%' }} />} />
                  <Legend />
                  <Area type="monotone" dataKey="soc" name="SOC" stroke="#22d3ee" strokeWidth={2.5} fill="url(#bmSocGrad)" />
                  <Line type="monotone" dataKey="soh" name="SOH" stroke="#2dd4bf" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Voltage & Current History" subtitle={`Persisted electrical profile (${range})`}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="time" />
                  <YAxis yAxisId="v" unit="V" />
                  <YAxis yAxisId="i" orientation="right" unit="A" />
                  <Tooltip content={<CustomTooltip unitMap={{ voltage: ' V', current: ' A' }} />} />
                  <Legend />
                  <Bar yAxisId="i" dataKey="current" name="Current" fill="#3b82f6" fillOpacity={0.48} radius={[4, 4, 0, 0]} />
                  <Line yAxisId="v" type="monotone" dataKey="voltage" name="Voltage" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 2.5 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title={`Temperature Dynamics (${unitSym})`} subtitle={`Persisted thermal history (${range})`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="time" />
                  <YAxis unit={unitSym} />
                  <Tooltip content={<CustomTooltip unitMap={{ tempDisplay: unitSym }} />} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="tempDisplay"
                    name="Temperature"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#fbbf24' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Existing 16-Module Visual Matrix (kept intact as sample module layout) */}
            <GlassCard className="flex flex-col">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    16-Module Cell Matrix (Sample Layout)
                  </h3>
                  <p className="text-xs text-slate-400">Visual reference — click any module tile for sample specs</p>
                </div>
                <Cpu className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
                {BATTERY_MODULES.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedModule(mod)}
                    className={cn(
                      'rounded-xl border p-2.5 text-left transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-cyan-400',
                      mod.status === 'warning'
                        ? 'border-amber-500/40 bg-amber-500/10 hover:border-amber-400'
                        : 'border-cyan-500/25 bg-cyan-500/8 hover:border-cyan-400/60'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-100">{mod.id}</span>
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          mod.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'
                        )}
                      />
                    </div>
                    <p className="mt-1 font-display text-sm font-semibold tabular-nums text-cyan-200">
                      {mod.voltage} V
                    </p>
                    <p className="text-[10px] tabular-nums text-slate-400">
                      {formatTemp(mod.temperatureC, tempUnit)} • {mod.soc}%
                    </p>
                  </button>
                ))}
              </div>
            </GlassCard>
          </section>

          {/* Parameter Summary Table */}
          <GlassCard>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Latest Reading Parameter Summary
                </h3>
              </div>
              <StatusBadge variant="info" dot={false}>PostgreSQL Record #{latest.id}</StatusBadge>
            </div>
            <DataTable
              caption="Summary of latest persisted battery reading"
              columns={[
                { key: 'parameter', label: 'Parameter', sortable: true },
                { key: 'current', label: 'Current Reading', sortable: true },
                { key: 'range', label: 'Nominal Operating Range' },
                {
                  key: 'status',
                  label: 'Status',
                  render: (r) => (
                    <StatusBadge variant={r.status === 'warning' ? 'warning' : 'normal'}>
                      {r.status === 'warning' ? 'Monitor' : 'Normal'}
                    </StatusBadge>
                  ),
                },
                { key: 'note', label: 'Notes' },
              ]}
              rows={parameterSummary}
            />
          </GlassCard>
        </>
      )}

      {/* Module Detail Modal */}
      <Modal
        open={Boolean(selectedModule)}
        onClose={() => setSelectedModule(null)}
        title={selectedModule ? `${selectedModule.label} (${selectedModule.id})` : ''}
        subtitle={selectedModule ? `${selectedModule.zone} • Sample module reference` : ''}
      >
        {selectedModule && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Module Voltage</p>
                <p className="font-display text-xl font-semibold text-cyan-300">{selectedModule.voltage} V</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Temperature</p>
                <p className="font-display text-xl font-semibold text-blue-300">
                  {formatTemp(selectedModule.temperatureC, tempUnit)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Module SOC</p>
                <p className="font-display text-xl font-semibold text-teal-300">{selectedModule.soc}%</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Module SOH</p>
                <p className="font-display text-lg font-semibold text-slate-100">{selectedModule.soh}%</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Internal Resistance</p>
                <p className="font-display text-lg font-semibold text-slate-100">{selectedModule.internalResistance} mΩ</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Balancing State</p>
                <p className="mt-1 text-xs font-semibold text-emerald-300">{selectedModule.balanceState}</p>
              </div>
            </div>
            <p className="rounded-xl border border-blue-500/25 bg-blue-500/8 p-3 text-xs text-blue-200">
              Note: Individual module cards are sample pack-level layout references; pack-level time-series telemetry above is persisted directly in PostgreSQL.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
