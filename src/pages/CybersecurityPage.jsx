import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Radio,
  RefreshCw,
  AlertCircle,
  Loader2,
  FlaskConical,
  BrainCircuit,
  Info,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import cyberShieldImg from '../assets/cyber-shield.jpg'
import { PageHeader } from '../components/ui/PageHeader'
import { GlassCard } from '../components/ui/GlassCard'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { FilterPills } from '../components/ui/FilterPills'
import { ChartCard } from '../components/ui/ChartCard'
import { CustomTooltip } from '../components/ui/CustomTooltip'
import { DataTable } from '../components/ui/DataTable'
import { Modal } from '../components/ui/Modal'
import { authFetch } from '../utils/authService'

const SEVERITY_FILTERS = [
  { id: 'all', label: 'All Events' },
  { id: 'normal', label: 'Normal' },
  { id: 'warning', label: 'Warning' },
  { id: 'critical', label: 'Critical' },
]

const SYNTHETIC_CASES = [
  {
    id: 'normal',
    label: 'Test Normal Frame',
    payload: {
      source: 'BMS-Gateway-CAN0',
      voltage_v: 392.0,
      current_a: 42.0,
      temperature_c: 29.5,
      soc_pct: 76.0,
      packet_interval_ms: 50,
      is_synthetic_test: true,
    },
  },
  {
    id: 'voltage_jump',
    label: 'Test Voltage Jump',
    payload: {
      source: 'BMS-CellBus-01',
      voltage_v: 392.0,
      current_a: 40.0,
      temperature_c: 31.0,
      delta_voltage_v: 38.5,
      is_synthetic_test: true,
    },
  },
  {
    id: 'spoofed_soc',
    label: 'Test Spoofed SOC Conflict',
    payload: {
      source: 'BMS-Telemetry-Check',
      voltage_v: 388.0,
      current_a: 65.0,
      temperature_c: 32.0,
      soc_pct: 64.0,
      delta_soc_pct: -12.0,
      is_synthetic_test: true,
    },
  },
  {
    id: 'thermal_spike',
    label: 'Test Thermal Spike',
    payload: {
      source: 'BMS-Thermal-Loop',
      voltage_v: 390.0,
      current_a: 95.0,
      temperature_c: 47.5,
      delta_temp_c: 11.2,
      is_synthetic_test: true,
    },
  },
]

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return iso
  }
}

export function CybersecurityPage() {
  const [severityFilter, setSeverityFilter] = useState('all')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyAction, setBusyAction] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const loadAlerts = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true)
      setError('')
      try {
        const res = await authFetch(
          `/api/cybersecurity/alerts?severity=${encodeURIComponent(severityFilter)}&limit=100`
        )
        if (!res.ok) {
          const d = await res.json().catch(() => null)
          throw new Error(d?.detail || `Failed to load security alerts (${res.status}).`)
        }
        setSummary(await res.json())
      } catch (err) {
        setError(
          err?.message === 'Failed to fetch'
            ? 'Unable to reach FastAPI cybersecurity monitoring service.'
            : err?.message || 'Unable to load security alerts.'
        )
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [severityFilter]
  )

  useEffect(() => {
    const t = setTimeout(() => {
      loadAlerts()
    }, 0)
    return () => clearTimeout(t)
  }, [loadAlerts])

  const runSyntheticCase = async (testCase) => {
    setBusyAction(testCase.id)
    setError('')
    setActionMessage('')
    try {
      const res = await authFetch('/api/cybersecurity/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testCase.payload),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.detail || `Analysis request failed (${res.status}).`)
      }
      setActionMessage(
        `Synthetic test logged as ${data.alert.alert_code} (${data.alert.severity.toUpperCase()}, risk ${data.alert.risk_score}/100).`
      )
      await loadAlerts({ silent: true })
    } catch (err) {
      setError(err?.message || 'Unable to run anomaly analysis.')
    } finally {
      setBusyAction('')
    }
  }

  const handleTrainBaseline = async () => {
    setBusyAction('train')
    setError('')
    setActionMessage('')
    try {
      const res = await authFetch('/api/cybersecurity/train-baseline', {
        method: 'POST',
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.detail || `Baseline training failed (${res.status}).`)
      }
      setActionMessage(
        `Isolation Forest baseline trained on ${data.training_rows} stored battery_readings rows (unsupervised).`
      )
      await loadAlerts({ silent: true })
    } catch (err) {
      setError(err?.message || 'Unable to train Isolation Forest baseline.')
    } finally {
      setBusyAction('')
    }
  }

  const alerts = useMemo(() => summary?.alerts || [], [summary])

  const timelineData = useMemo(() => {
    return [...alerts]
      .reverse()
      .slice(-24)
      .map((a) => ({
        time: formatTime(a.detected_at),
        score: a.anomaly_score,
        threshold: 0.6,
      }))
  }, [alerts])

  const categoryData = useMemo(() => {
    const counts = new Map()
    alerts.forEach((a) => {
      counts.set(a.event_type, (counts.get(a.event_type) || 0) + 1)
    })
    const palette = ['#06b6d4', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444']
    return Array.from(counts.entries())
      .slice(0, 6)
      .map(([category, count], idx) => ({
        category: category.length > 22 ? `${category.slice(0, 21)}…` : category,
        count,
        color: palette[idx % palette.length],
      }))
  }, [alerts])

  const ifStatus = summary?.isolation_forest?.status === 'trained'

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Cybersecurity Monitoring"
        subtitle="PostgreSQL-backed EV telemetry anomaly detection using consistency rules and optional unsupervised Isolation Forest baseline."
        badgeText={summary ? `${summary.total_analyzed} Analyzed` : 'PostgreSQL Alert Log'}
        actions={
          <button
            type="button"
            onClick={() => loadAlerts()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Alerts</span>
          </button>
        }
      />

      {/* Explicit Limitation Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/8 px-4 py-3 text-xs text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <p>
          <strong>No Attack Accuracy Claimed:</strong>{' '}
          {summary?.limitation_notice ||
            'No real labelled EV cyberattack dataset is loaded. Battery telemetry anomaly detection identifies abnormal signal patterns only and does not prove detection of every real cyberattack.'}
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

      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2.5 text-xs text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Shield Hero + Model Status */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <GlassCard className="relative flex flex-col items-center justify-between gap-6 overflow-hidden p-6 sm:flex-row xl:col-span-7">
          <div className="relative z-10 flex-1 space-y-3">
            <StatusBadge
              variant={
                (summary?.critical_count || 0) > 0
                  ? 'critical'
                  : (summary?.warning_count || 0) > 0
                    ? 'warning'
                    : 'success'
              }
            >
              {summary?.overall_status || 'Loading status...'}
            </StatusBadge>
            <h2 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
              Posture Index:{' '}
              <span className="text-gradient-ev">
                {summary ? `${summary.posture_score}/100` : '—'}
              </span>
            </h2>
            <p className="max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
              Evaluates voltage, current, temperature, SOC consistency, abrupt deltas, and optional frame timing. Alerts persist in PostgreSQL with explicit <strong className="text-slate-100">Synthetic Test</strong> tagging when triggered manually.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300">
                <Radio className="h-3.5 w-3.5 text-cyan-400" />
                {summary ? `${summary.synthetic_test_count} synthetic test(s)` : 'PostgreSQL live'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300">
                <Lock className="h-3.5 w-3.5 text-violet-400" />
                {ifStatus ? 'Isolation Forest Active' : 'Rules Layer Active'}
              </span>
            </div>
          </div>

          <div className="relative h-44 w-44 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#060d1f] shadow-[0_0_40px_rgba(6,182,212,0.18)] sm:h-48 sm:w-48">
            <img
              src={cyberShieldImg}
              alt="Holographic EV cybersecurity shield protecting battery circuits"
              className="h-full w-full object-cover"
            />
          </div>
        </GlassCard>

        {/* Isolation Forest Baseline + Synthetic Test Trigger */}
        <GlassCard className="flex flex-col justify-between gap-4 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-violet-400" />
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Unsupervised Baseline (Isolation Forest)
                </h3>
              </div>
              <StatusBadge variant={ifStatus ? 'success' : 'planned'} dot={false}>
                {ifStatus ? 'Trained' : 'Not Trained'}
              </StatusBadge>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              {ifStatus
                ? `Trained on ${summary.isolation_forest.training_rows} stored battery_readings rows (no attack labels used; precision/recall not claimed).`
                : summary?.isolation_forest?.reason || 'Requires ≥ 20 stored battery_readings rows.'}
            </p>
            <button
              type="button"
              onClick={handleTrainBaseline}
              disabled={busyAction === 'train'}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/12 px-3 py-1.5 text-[11px] font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-60"
            >
              {busyAction === 'train' && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Train Isolation Forest Baseline</span>
            </button>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <FlaskConical className="h-3.5 w-3.5 text-cyan-400" />
              <span>Run Synthetic Test Case (Clearly Tagged)</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SYNTHETIC_CASES.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => runSyntheticCase(tc)}
                  disabled={Boolean(busyAction)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-3 py-2 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
                >
                  {busyAction === tc.id && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{tc.label}</span>
                </button>
              ))}
            </div>
          </div>
        </GlassCard>
      </section>

      {/* Live Statistics KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Normal Events"
          icon={CheckCircle2}
          value={summary?.normal_count ?? 0}
          description="Within expected bounds"
          accent="emerald"
        />
        <StatCard
          title="Warning Alerts"
          icon={AlertTriangle}
          value={summary?.warning_count ?? 0}
          status={(summary?.warning_count || 0) > 0 ? 'warning' : 'normal'}
          description="Abnormal delta or mild breach"
          accent="amber"
        />
        <StatCard
          title="Critical Alerts"
          icon={ShieldAlert}
          value={summary?.critical_count ?? 0}
          status={(summary?.critical_count || 0) > 0 ? 'critical' : 'normal'}
          description="Severe threshold / spoof conflict"
          accent="violet"
        />
        <StatCard
          title="Protection Posture"
          icon={ShieldCheck}
          value={summary?.posture_score ?? 100}
          unit="/100"
          progress={summary?.posture_score ?? 100}
          description="Heuristic score from active alerts"
          accent="cyan"
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCard
          title="Anomaly Score Timeline"
          subtitle="Persisted analysis records vs warning threshold (0.60)"
          className="lg:col-span-7"
        >
          {timelineData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="anomGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 1]} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine
                  y={0.6}
                  stroke="#ef4444"
                  strokeDasharray="5 4"
                  label={{ value: 'Alert Threshold (0.60)', fill: '#fca5a5', fontSize: 10, position: 'insideTopRight' }}
                />
                <Area type="monotone" dataKey="score" name="Anomaly Score" stroke="#22d3ee" strokeWidth={2.5} fill="url(#anomGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No persisted alert records yet. Run a synthetic test case above or call POST /api/cybersecurity/analyze.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Detected Event Categories"
          subtitle="Counts grouped from PostgreSQL security_alerts"
          className="lg:col-span-5"
        >
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 6, right: 16, left: 24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="category" width={125} tick={{ fontSize: 10, fill: '#cbd5e1' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Events" radius={[0, 6, 6, 0]}>
                  {categoryData.map((item) => (
                    <Cell key={item.category} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No categorized events yet.
            </div>
          )}
        </ChartCard>
      </section>

      {/* Alert History Table */}
      <GlassCard>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Security Alert History (PostgreSQL)
            </h3>
            <p className="text-xs text-slate-400">
              Click any row to inspect anomaly details, detection method, and telemetry snapshot.
            </p>
          </div>
          <FilterPills
            options={SEVERITY_FILTERS}
            value={severityFilter}
            onChange={setSeverityFilter}
            ariaLabel="Filter security alerts by severity"
          />
        </div>

        <DataTable
          caption="PostgreSQL cybersecurity alert history"
          onRowClick={(row) => setSelectedEvent(row)}
          emptyMessage={
            loading ? 'Loading alerts from PostgreSQL...' : 'No security alerts logged yet.'
          }
          columns={[
            { key: 'alert_code', label: 'Alert ID', sortable: true },
            {
              key: 'detected_at',
              label: 'Timestamp',
              sortable: true,
              render: (r) => <span className="whitespace-nowrap">{formatTime(r.detected_at)}</span>,
            },
            { key: 'event_type', label: 'Event Activity', sortable: true },
            { key: 'source', label: 'Source', sortable: true },
            {
              key: 'severity',
              label: 'Severity',
              sortable: true,
              render: (r) => (
                <StatusBadge variant={r.severity === 'critical' ? 'critical' : r.severity === 'warning' ? 'warning' : 'normal'}>
                  {r.severity}
                </StatusBadge>
              ),
            },
            {
              key: 'risk_score',
              label: 'Risk',
              sortable: true,
              align: 'right',
              render: (r) => <span className="tabular-nums font-semibold">{r.risk_score}/100</span>,
            },
            {
              key: 'is_synthetic_test',
              label: 'Origin',
              render: (r) =>
                r.is_synthetic_test ? (
                  <StatusBadge variant="demo" dot={false}>Synthetic Test</StatusBadge>
                ) : (
                  <StatusBadge variant="info" dot={false}>Telemetry</StatusBadge>
                ),
            },
          ]}
          rows={alerts}
        />
      </GlassCard>

      {/* Alert Detail Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent ? `${selectedEvent.alert_code} — ${selectedEvent.event_type}` : ''}
        subtitle={
          selectedEvent
            ? `${formatTime(selectedEvent.detected_at)} • Source: ${selectedEvent.source} • Method: ${selectedEvent.detection_method}`
            : ''
        }
      >
        {selectedEvent && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                variant={
                  selectedEvent.severity === 'critical'
                    ? 'critical'
                    : selectedEvent.severity === 'warning'
                      ? 'warning'
                      : 'normal'
                }
              >
                {selectedEvent.severity.toUpperCase()} ({selectedEvent.risk_score}/100)
              </StatusBadge>
              {selectedEvent.is_synthetic_test && (
                <StatusBadge variant="demo">Synthetic Test Case</StatusBadge>
              )}
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Anomaly Details
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{selectedEvent.details}</p>
            </div>
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-4">
              <p className="text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
                Recommended Response
              </p>
              <p className="mt-1 text-xs leading-relaxed text-cyan-100">
                {selectedEvent.recommendation}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Telemetry Snapshot
              </p>
              <pre className="overflow-x-auto font-mono text-[11px] text-cyan-200">
                {JSON.stringify(selectedEvent.telemetry_snapshot, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
