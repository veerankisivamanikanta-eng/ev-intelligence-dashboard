import { Link } from 'react-router-dom'
import {
  BatteryCharging,
  HeartPulse,
  Thermometer,
  Zap,
  Clock,
  ShieldCheck,
  ArrowRight,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Info,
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
import heroEvImg from '../assets/hero-ev.jpg'
import { GlassCard } from '../components/ui/GlassCard'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ChartCard } from '../components/ui/ChartCard'
import { CustomTooltip } from '../components/ui/CustomTooltip'
import { Battery3D } from '../components/three/Battery3D'
import {
  OVERVIEW_KPIS,
  TELEMETRY_BY_RANGE,
  SOH_LONG_TREND,
  RECENT_ACTIVITIES,
} from '../data/telemetryData'
import { usePreferences } from '../hooks/usePreferences'
import { convertTempValue, formatTemp, tempUnitSymbol } from '../utils/formatters'

export function OverviewPage() {
  const { preferences } = usePreferences()
  const tempUnit = preferences.dashboard.tempUnit
  const unitSym = tempUnitSymbol(tempUnit)
  const chartData = TELEMETRY_BY_RANGE['24h'].map((pt) => ({
    ...pt,
    tempDisplay: convertTempValue(pt.tempC, tempUnit),
  }))

  return (
    <div className="space-y-6 density-gap">
      {/* Welcome Hero Section with EV Visual */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-[#071022] shadow-2xl shadow-black/50">
        <img
          src={heroEvImg}
          alt="Futuristic electric vehicle studio visual"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050b19] via-[#061026]/88 to-[#061026]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#060f23] to-transparent"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:p-10">
          <div className="max-w-xl">
            <StatusBadge variant="info" className="mb-3">
              AI-Powered EV Intelligence • Sample Showcase
            </StatusBadge>
            <h1 className="font-display text-3xl font-bold tracking-tight text-gradient-ev sm:text-4xl">
              Welcome to EV Intelligence
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
              Monitor battery performance, understand AI predictions, optimize charging, and identify cybersecurity anomalies.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/battery-monitoring"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-900/40 transition hover:brightness-110"
              >
                <span>Open Battery Monitoring</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/cybersecurity"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600/80 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-slate-100 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-200"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                <span>Inspect Security Monitor</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-auto">
            <div className="rounded-2xl border border-slate-700/60 bg-[#071229]/80 px-4 py-3 backdrop-blur-md">
              <p className="text-[11px] text-slate-400">Est. Range</p>
              <p className="font-display text-lg font-semibold text-cyan-300 tabular-nums">
                {OVERVIEW_KPIS.soc.rangeEstimateKm} km
              </p>
            </div>
            <div className="rounded-2xl border border-slate-700/60 bg-[#071229]/80 px-4 py-3 backdrop-blur-md">
              <p className="text-[11px] text-slate-400">Charge Power</p>
              <p className="font-display text-lg font-semibold text-teal-300 tabular-nums">
                {OVERVIEW_KPIS.voltage.powerKw} kW
              </p>
            </div>
            <div className="col-span-2 rounded-2xl border border-slate-700/60 bg-[#071229]/80 px-4 py-3 backdrop-blur-md sm:col-span-1">
              <p className="text-[11px] text-slate-400">Pack Cycles</p>
              <p className="font-display text-lg font-semibold text-blue-300 tabular-nums">
                {OVERVIEW_KPIS.soh.cyclesCompleted}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Main KPI Summary Cards */}
      <section aria-label="Battery and cybersecurity summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Battery State of Charge (SOC)"
          icon={BatteryCharging}
          value={OVERVIEW_KPIS.soc.value}
          decimals={1}
          unit={OVERVIEW_KPIS.soc.unit}
          delta={`${OVERVIEW_KPIS.soc.delta} sample`}
          description={OVERVIEW_KPIS.soc.description}
          progress={OVERVIEW_KPIS.soc.value}
          accent="cyan"
        />
        <StatCard
          title="Battery State of Health (SOH)"
          icon={HeartPulse}
          value={OVERVIEW_KPIS.soh.value}
          decimals={1}
          unit={OVERVIEW_KPIS.soh.unit}
          delta={OVERVIEW_KPIS.soh.delta}
          description={OVERVIEW_KPIS.soh.description}
          progress={OVERVIEW_KPIS.soh.value}
          accent="teal"
        />
        <StatCard
          title="Battery Temperature"
          icon={Thermometer}
          value={convertTempValue(OVERVIEW_KPIS.temperature.valueC, tempUnit)}
          decimals={1}
          unit={unitSym}
          delta={`Spread ${(tempUnit === 'F' ? (OVERVIEW_KPIS.temperature.spreadC * 9) / 5 : OVERVIEW_KPIS.temperature.spreadC).toFixed(1)}${unitSym}`}
          description={OVERVIEW_KPIS.temperature.description}
          progress={62}
          accent="electric"
        />
        <StatCard
          title="Battery Voltage"
          icon={Zap}
          value={OVERVIEW_KPIS.voltage.value}
          decimals={1}
          unit={OVERVIEW_KPIS.voltage.unit}
          delta={OVERVIEW_KPIS.voltage.delta}
          description={OVERVIEW_KPIS.voltage.description}
          progress={88}
          accent="cyan"
        />
        <StatCard
          title="Remaining Useful Life (RUL)"
          icon={Clock}
          value={OVERVIEW_KPIS.rul.value}
          decimals={0}
          unit={OVERVIEW_KPIS.rul.unit}
          delta={OVERVIEW_KPIS.rul.delta}
          description={OVERVIEW_KPIS.rul.description}
          progress={74}
          accent="violet"
        />
        <StatCard
          title="Cybersecurity Status"
          icon={ShieldCheck}
          value={OVERVIEW_KPIS.cybersecurity.value}
          unit={`• ${OVERVIEW_KPIS.cybersecurity.score}${OVERVIEW_KPIS.cybersecurity.unit}`}
          delta={OVERVIEW_KPIS.cybersecurity.delta}
          status="warning"
          description={OVERVIEW_KPIS.cybersecurity.description}
          progress={OVERVIEW_KPIS.cybersecurity.score}
          accent="emerald"
        />
      </section>

      {/* Standout 3D Battery Visualization + Live-Style Pack Stats */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <GlassCard className="relative overflow-hidden xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                Interactive 3D Battery Pack Visualization
              </h2>
              <p className="text-xs text-slate-400">
                16-module cutaway representation illustrating sample SOC, thermal state, and bus energy flow.
              </p>
            </div>
            <StatusBadge variant="demo">3D Sample Model</StatusBadge>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="rounded-2xl border border-slate-800/80 bg-[radial-gradient(circle_at_50%_45%,rgba(6,182,212,0.12),rgba(4,10,22,0.92)_72%)]">
                <Battery3D
                  soc={OVERVIEW_KPIS.soc.value}
                  tempC={OVERVIEW_KPIS.temperature.valueC}
                  isCharging
                  height={310}
                />
              </div>
            </div>

            <div className="space-y-3 lg:col-span-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Charge Percentage</span>
                  <span className="text-cyan-300 font-semibold">Charging (Sample)</span>
                </div>
                <p className="mt-1 font-display text-3xl font-bold text-slate-50 tabular-nums">
                  {OVERVIEW_KPIS.soc.value}%
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="animate-energy-flow h-full rounded-full"
                    style={{ width: `${OVERVIEW_KPIS.soc.value}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/65 p-3">
                  <p className="text-[11px] text-slate-400">Pack Health</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-teal-300 tabular-nums">
                    {OVERVIEW_KPIS.soh.value}%
                  </p>
                  <p className="text-[10px] text-slate-500">Nominal SOH</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/65 p-3">
                  <p className="text-[11px] text-slate-400">Temperature</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-blue-300 tabular-nums">
                    {formatTemp(OVERVIEW_KPIS.temperature.valueC, tempUnit)}
                  </p>
                  <p className="text-[10px] text-slate-500">Cell Mean</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/65 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Operating State</span>
                  <span className="font-medium text-emerald-300">Active Balanced Charge</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Bus Voltage / Current</span>
                  <span className="tabular-nums text-slate-200">392.6 V / 108.4 A</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Thermal Spread</span>
                  <span className="tabular-nums text-slate-200">
                    {tempUnit === 'F' ? '3.8°F' : '2.1°C'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* System Activity Panel */}
        <GlassCard className="flex flex-col xl:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-50">
                Recent System Activity
              </h2>
              <p className="text-xs text-slate-400">Demonstration event timeline</p>
            </div>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>

          <div className="flex-1 space-y-3">
            {RECENT_ACTIVITIES.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-900/55 p-3 transition hover:border-cyan-500/30"
              >
                <span className="mt-0.5 shrink-0">
                  {act.severity === 'warning' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  ) : act.severity === 'info' ? (
                    <Info className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-slate-100">{act.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-500">{act.time}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{act.detail}</p>
                  <span className="mt-1.5 inline-block rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {act.category} • Sample
                  </span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* Performance Charts Grid */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Battery SOC Trend (24h Sample)"
          subtitle="Illustrative state-of-charge progression across drive & charge windows"
          rightSlot={<StatusBadge variant="demo" dot={false}>Sample</StatusBadge>}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="ovSocGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="time" />
              <YAxis domain={[30, 100]} unit="%" />
              <Tooltip content={<CustomTooltip unitMap={{ soc: '%' }} />} />
              <Legend />
              <Area
                type="monotone"
                dataKey="soc"
                name="SOC"
                stroke="#22d3ee"
                strokeWidth={2.5}
                fill="url(#ovSocGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={`Battery Temperature Trend (${unitSym})`}
          subtitle="Sample pack mean temperature profile over 24 hours"
          rightSlot={<StatusBadge variant="demo" dot={false}>Sample</StatusBadge>}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="ovTempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="time" />
              <YAxis unit={unitSym} />
              <Tooltip content={<CustomTooltip unitMap={{ tempDisplay: unitSym }} />} />
              <Legend />
              <Area
                type="monotone"
                dataKey="tempDisplay"
                name="Temperature"
                stroke="#60a5fa"
                strokeWidth={2.5}
                fill="url(#ovTempGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Voltage & Current Monitoring"
          subtitle="Sample pack bus voltage (V) and charge/discharge current (A)"
          rightSlot={<StatusBadge variant="demo" dot={false}>Sample</StatusBadge>}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="time" />
              <YAxis yAxisId="left" domain={[365, 405]} unit="V" />
              <YAxis yAxisId="right" orientation="right" unit="A" />
              <Tooltip content={<CustomTooltip unitMap={{ voltage: ' V', current: ' A' }} />} />
              <Legend />
              <Bar yAxisId="right" dataKey="current" name="Current" fill="#14b8a6" fillOpacity={0.45} radius={[4, 4, 0, 0]} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="voltage"
                name="Voltage"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#38bdf8' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Battery Health (SOH) Trend"
          subtitle="Annual illustrative capacity retention vs nominal degradation curve"
          rightSlot={<StatusBadge variant="demo" dot={false}>Sample</StatusBadge>}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={SOH_LONG_TREND} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="month" />
              <YAxis domain={[91, 98]} unit="%" />
              <Tooltip content={<CustomTooltip unitMap={{ soh: '%', baseline: '%' }} />} />
              <Legend />
              <Line type="monotone" dataKey="soh" name="Sample SOH" stroke="#2dd4bf" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line
                type="monotone"
                dataKey="baseline"
                name="Reference Baseline"
                stroke="#8b5cf6"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>
    </div>
  )
}
