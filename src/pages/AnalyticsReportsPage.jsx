import { useCallback, useEffect, useState } from 'react'
import {
  Download,
  FileText,
  BatteryCharging,
  Thermometer,
  Zap,
  ShieldAlert,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  Loader2,
  BrainCircuit,
  Info,
} from 'lucide-react'
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { PageHeader } from '../components/ui/PageHeader'
import { FilterPills } from '../components/ui/FilterPills'
import { StatCard } from '../components/ui/StatCard'
import { ChartCard } from '../components/ui/ChartCard'
import { CustomTooltip } from '../components/ui/CustomTooltip'
import { GlassCard } from '../components/ui/GlassCard'
import { DataTable } from '../components/ui/DataTable'
import { StatusBadge } from '../components/ui/StatusBadge'
import { usePreferences } from '../hooks/usePreferences'
import { convertTempValue, tempUnitSymbol } from '../utils/formatters'
import { exportAnalyticsPDF } from '../utils/exporters'
import { authFetch } from '../utils/authService'

const PERIOD_OPTIONS = [
  { id: '24h', label: '24h' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: 'all', label: 'All Time' },
]

function EmptyChartMessage({ text }) {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/35 px-4 text-center text-xs text-slate-400">
      {text}
    </div>
  )
}

export function AnalyticsReportsPage() {
  const { preferences } = usePreferences()
  const tempUnit = preferences.dashboard.tempUnit
  const unitSym = tempUnitSymbol(tempUnit)

  const [period, setPeriod] = useState('30d')
  const [vehicleId, setVehicleId] = useState('all')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exportMsg, setExportMsg] = useState('')

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await authFetch(
        `/api/analytics/overview?range=${encodeURIComponent(period)}&vehicle_id=${encodeURIComponent(vehicleId)}`
      )
      if (!res.ok) {
        const d = await res.json().catch(() => null)
        throw new Error(d?.detail || `Failed to load analytics (${res.status}).`)
      }
      setData(await res.json())
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch'
          ? 'Unable to reach FastAPI analytics service.'
          : err?.message || 'Unable to load analytics.'
      )
    } finally {
      setLoading(false)
    }
  }, [period, vehicleId])

  useEffect(() => {
    const t = setTimeout(() => {
      loadAnalytics()
    }, 0)
    return () => clearTimeout(t)
  }, [loadAnalytics])

  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label || period
  const bs = data?.battery_summary
  const cs = data?.cybersecurity_summary

  const handleExportCSV = async () => {
    setExportMsg('')
    setError('')
    try {
      const res = await authFetch(
        `/api/analytics/export/csv?range=${encodeURIComponent(period)}&vehicle_id=${encodeURIComponent(vehicleId)}`
      )
      if (!res.ok) {
        throw new Error(`CSV export failed (${res.status}).`)
      }
      const blob = await res.blob()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `ev-intelligence-analytics-${period}-${vehicleId}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)
      setExportMsg(
        data?.has_battery_data
          ? 'PostgreSQL CSV analytics report downloaded.'
          : 'CSV exported with headers (0 records currently stored in selected filter).'
      )
      setTimeout(() => setExportMsg(''), 3500)
    } catch (err) {
      setError(err?.message || 'Unable to export CSV.')
    }
  }

  const handleExportPDF = () => {
    if (!data) return
    const tableHeaders = ['Timestamp', 'Vehicle', 'Voltage (V)', 'Current (A)', 'Temp (°C)', 'SOC (%)', 'Status']
    const tableRows = (data.breakdown_rows || []).map((r) => [
      new Date(r.timestamp).toLocaleString(),
      r.vehicle_id,
      String(r.voltage_v),
      String(r.current_a),
      String(r.temperature_c),
      r.soc_pct !== null ? String(r.soc_pct) : '—',
      r.charging_status,
    ])
    if (tableRows.length === 0) {
      tableRows.push(['No records stored', vehicleId, '—', '—', '—', '—', '—'])
    }

    exportAnalyticsPDF({
      periodLabel: `${periodLabel} • ${vehicleId}`,
      summaryCards: [
        { label: 'Total Battery Records', value: `${bs?.total_records ?? 0}` },
        { label: 'Average SOC (%)', value: bs?.avg_soc_pct !== null && bs?.avg_soc_pct !== undefined ? `${bs.avg_soc_pct}%` : '—' },
        { label: 'Average SOH (%)', value: bs?.avg_soh_pct !== null && bs?.avg_soh_pct !== undefined ? `${bs.avg_soh_pct}%` : '—' },
        {
          label: `Mean Temp (${unitSym})`,
          value: bs?.avg_temperature_c !== null && bs?.avg_temperature_c !== undefined ? `${convertTempValue(bs.avg_temperature_c, tempUnit)}${unitSym}` : '—',
        },
        { label: 'Est. Charging Energy', value: `${bs?.estimated_charging_kwh ?? 0} kWh` },
        { label: 'Security Alerts', value: `${cs?.total_events ?? 0}` },
      ],
      tableHeaders,
      tableRows,
    })
    setExportMsg('PDF report generated from actual backend analytics.')
    setTimeout(() => setExportMsg(''), 3500)
  }

  const trendSeries = (data?.trends || []).map((pt) => ({
    ...pt,
    tempDisplay: pt.avg_temp_c !== null ? convertTempValue(pt.avg_temp_c, tempUnit) : null,
  }))

  const tableObjects = (data?.breakdown_rows || []).map((r, idx) => ({
    id: `row-${idx}`,
    timestamp: new Date(r.timestamp).toLocaleString(),
    vehicle_id: r.vehicle_id,
    voltage: `${r.voltage_v} V`,
    current: `${r.current_a} A`,
    temp: `${convertTempValue(r.temperature_c, tempUnit)}${unitSym}`,
    soc: r.soc_pct !== null ? `${r.soc_pct}%` : '—',
    source: r.data_source,
  }))

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Analytics & Reports"
        subtitle="Real analytics computed strictly from PostgreSQL records and saved model evaluation files. Zero fabricated figures."
        badgeText={data?.has_battery_data || data?.has_security_data ? 'Live PostgreSQL Analytics' : 'Awaiting Stored Data'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by vehicle or battery ID"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="all">All Vehicles</option>
              {(data?.available_vehicles || []).map((vid) => (
                <option key={vid} value={vid}>
                  {vid}
                </option>
              ))}
            </select>
            <FilterPills
              options={PERIOD_OPTIONS}
              value={period}
              onChange={setPeriod}
              ariaLabel="Select analytics date range"
            />
            <button
              type="button"
              onClick={loadAnalytics}
              disabled={loading}
              aria-label="Refresh analytics"
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 p-2 text-cyan-400 hover:border-cyan-400/50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <Download className="h-3.5 w-3.5 text-cyan-400" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              disabled={!data}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-950/40 transition hover:brightness-110 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/8 px-4 py-3 text-xs text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <p>
          {data?.disclaimer ||
            'All figures are computed directly from stored PostgreSQL records and verified model evaluation files. No fabricated analytics or placeholder accuracy scores are returned.'}
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-4 py-2.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {exportMsg && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2.5 text-xs font-medium text-emerald-200">
          {exportMsg}
        </div>
      )}

      {loading && !data ? (
        <GlassCard className="flex items-center justify-center gap-3 py-14 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          <span>Computing analytics from PostgreSQL...</span>
        </GlassCard>
      ) : (
        <>
          {/* Summary KPI Row */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Average SOC / SOH"
              icon={BatteryCharging}
              value={bs?.avg_soc_pct !== null && bs?.avg_soc_pct !== undefined ? `${bs.avg_soc_pct}%` : '—'}
              delta={bs?.avg_soh_pct !== null && bs?.avg_soh_pct !== undefined ? `SOH ${bs.avg_soh_pct}%` : 'No data'}
              description={`${bs?.total_records ?? 0} battery record(s)`}
              accent="cyan"
              showSampleTag={false}
            />
            <StatCard
              title="Mean Pack Temperature"
              icon={Thermometer}
              value={bs?.avg_temperature_c !== null && bs?.avg_temperature_c !== undefined ? convertTempValue(bs.avg_temperature_c, tempUnit) : '—'}
              decimals={1}
              unit={bs?.avg_temperature_c !== null && bs?.avg_temperature_c !== undefined ? unitSym : ''}
              description={
                bs?.max_temperature_c !== null && bs?.max_temperature_c !== undefined
                  ? `Range: ${convertTempValue(bs.min_temperature_c, tempUnit)}–${convertTempValue(bs.max_temperature_c, tempUnit)}${unitSym}`
                  : 'No thermal records yet'
              }
              accent="amber"
              showSampleTag={false}
            />
            <StatCard
              title="Est. Charging Energy"
              icon={Zap}
              value={bs?.estimated_charging_kwh ?? 0}
              decimals={2}
              unit="kWh"
              delta={`${bs?.charging_records ?? 0} charge pts`}
              description="Integrated across stored samples"
              accent="teal"
              showSampleTag={false}
            />
            <StatCard
              title="Security Alerts Logged"
              icon={ShieldAlert}
              value={cs?.total_events ?? 0}
              delta={cs?.anomaly_rate_pct !== null && cs?.anomaly_rate_pct !== undefined ? `${cs.anomaly_rate_pct}% flagged` : 'No alerts'}
              status={(cs?.critical_count || 0) > 0 ? 'critical' : (cs?.warning_count || 0) > 0 ? 'warning' : 'normal'}
              description={`${cs?.synthetic_test_count ?? 0} synthetic test case(s)`}
              accent="violet"
              showSampleTag={false}
            />
          </section>

          {/* Charts */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard title="SOC & SOH Trend Analysis" subtitle={`${periodLabel} (${vehicleId})`}>
              {trendSeries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trendSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip content={<CustomTooltip unitMap={{ avg_soc: '%', avg_soh: '%' }} />} />
                    <Legend />
                    <Bar dataKey="avg_soc" name="Avg SOC" fill="#06b6d4" fillOpacity={0.72} radius={[6, 6, 0, 0]} />
                    <Line type="monotone" dataKey="avg_soh" name="Avg SOH" stroke="#2dd4bf" strokeWidth={2.5} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChartMessage text="No battery telemetry records stored for this filter yet. Record readings on Battery Monitoring to populate real trends." />
              )}
            </ChartCard>

            <ChartCard title="Thermal Distribution Zones" subtitle="Reading counts by temperature band">
              {data?.has_battery_data ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.thermal_zones} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="zone" />
                    <YAxis allowDecimals={false} />
                    <Tooltip content={<CustomTooltip unitMap={{ count: ' pts' }} />} />
                    <Legend />
                    <Bar dataKey="count" name="Readings" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChartMessage text="No temperature readings available in PostgreSQL for this filter." />
              )}
            </ChartCard>

            <ChartCard title="Charging Mode Breakdown" subtitle="Record count and average power magnitude">
              {data?.has_battery_data ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charging_breakdown} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="mode" />
                    <YAxis yAxisId="cnt" allowDecimals={false} />
                    <YAxis yAxisId="kw" orientation="right" unit=" kW" />
                    <Tooltip content={<CustomTooltip unitMap={{ avg_power_kw: ' kW' }} />} />
                    <Legend />
                    <Bar yAxisId="cnt" dataKey="count" name="Readings" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                    <Bar yAxisId="kw" dataKey="avg_power_kw" name="Avg |Power|" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChartMessage text="No charging/discharging activity stored yet." />
              )}
            </ChartCard>

            <ChartCard title="Cybersecurity Alert Analytics" subtitle="Daily alert counts grouped by severity">
              {cs?.series?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cs.series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="normal" name="Normal" stackId="a" fill="#10b981" />
                    <Bar dataKey="warning" name="Warning" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="critical" name="Critical" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChartMessage text="No security alerts logged in PostgreSQL for this filter yet." />
              )}
            </ChartCard>
          </section>

          {/* Model Performance Comparison */}
          <GlassCard>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-violet-400" />
                <h3 className="font-display text-base font-semibold text-slate-100">
                  ML Model Performance Comparison (Actual Evaluation Files)
                </h3>
              </div>
              <StatusBadge variant={data?.has_trained_models ? 'success' : 'planned'}>
                {data?.has_trained_models ? 'Trained Models Present' : 'No Models Trained Yet'}
              </StatusBadge>
            </div>
            <DataTable
              caption="Model performance comparison from saved metrics"
              columns={[
                { key: 'display_name', label: 'Model Task', sortable: true },
                {
                  key: 'model_name',
                  label: 'Algorithm',
                  render: (r) => r.model_name || 'Not trained',
                },
                {
                  key: 'mae',
                  label: 'MAE',
                  align: 'right',
                  render: (r) => (r.mae !== null ? r.mae : '—'),
                },
                {
                  key: 'rmse',
                  label: 'RMSE',
                  align: 'right',
                  render: (r) => (r.rmse !== null ? r.rmse : '—'),
                },
                {
                  key: 'r2',
                  label: 'R² Score',
                  align: 'right',
                  render: (r) => (r.r2 !== null ? r.r2 : '—'),
                },
                {
                  key: 'status',
                  label: 'Status',
                  render: (r) => (
                    <StatusBadge variant={r.status === 'trained' ? 'success' : 'planned'}>
                      {r.status === 'trained' ? 'Trained' : 'Not Trained'}
                    </StatusBadge>
                  ),
                },
              ]}
              rows={(data?.model_comparison || []).map((m) => ({ ...m, id: m.task }))}
            />
          </GlassCard>

          {/* Breakdown Records Table */}
          <GlassCard>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-cyan-400" />
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Historical Telemetry Records ({periodLabel})
                </h3>
              </div>
              {data?.data_sources_present?.length > 0 && (
                <span className="font-mono text-[11px] text-cyan-300">
                  Sources: {data.data_sources_present.join(', ')}
                </span>
              )}
            </div>
            <DataTable
              caption="Stored battery records included in analytics report"
              emptyMessage="No stored battery readings match the selected date range and vehicle filter."
              columns={[
                { key: 'timestamp', label: 'Timestamp', sortable: true },
                { key: 'vehicle_id', label: 'Vehicle ID', sortable: true },
                { key: 'voltage', label: 'Voltage' },
                { key: 'current', label: 'Current' },
                { key: 'temp', label: 'Temp' },
                { key: 'soc', label: 'SOC' },
                { key: 'source', label: 'Source' },
              ]}
              rows={tableObjects}
            />
          </GlassCard>
        </>
      )}
    </div>
  )
}
