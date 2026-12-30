import { cn } from '../../utils/cn'
import { GlassCard } from './GlassCard'
import { AnimatedNumber } from './AnimatedNumber'
import { StatusBadge } from './StatusBadge'

const ACCENT_STYLES = {
  cyan: {
    iconBg: 'bg-cyan-500/14 text-cyan-300 border-cyan-400/25',
    bar: 'from-cyan-400 to-blue-500',
    glow: 'group-hover:border-cyan-400/35',
  },
  teal: {
    iconBg: 'bg-teal-500/14 text-teal-300 border-teal-400/25',
    bar: 'from-teal-400 to-emerald-400',
    glow: 'group-hover:border-teal-400/35',
  },
  electric: {
    iconBg: 'bg-blue-500/15 text-blue-300 border-blue-400/25',
    bar: 'from-blue-400 to-cyan-400',
    glow: 'group-hover:border-blue-400/35',
  },
  amber: {
    iconBg: 'bg-amber-500/14 text-amber-300 border-amber-400/25',
    bar: 'from-amber-400 to-orange-400',
    glow: 'group-hover:border-amber-400/35',
  },
  emerald: {
    iconBg: 'bg-emerald-500/14 text-emerald-300 border-emerald-400/25',
    bar: 'from-emerald-400 to-teal-400',
    glow: 'group-hover:border-emerald-400/35',
  },
  violet: {
    iconBg: 'bg-violet-500/14 text-violet-300 border-violet-400/25',
    bar: 'from-violet-400 to-blue-400',
    glow: 'group-hover:border-violet-400/35',
  },
}

export function StatCard({
  title,
  icon: Icon,
  value,
  decimals = 0,
  unit = '',
  delta,
  description,
  progress,
  status = 'normal',
  accent = 'cyan',
  showSampleTag = true,
}) {
  const style = ACCENT_STYLES[accent] || ACCENT_STYLES.cyan
  const isNumeric = typeof value === 'number'

  return (
    <GlassCard hover className={cn('group relative flex flex-col justify-between overflow-hidden', style.glow)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-20 blur-2xl"
        style={{ background: 'var(--accent-primary)' }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', style.iconBg)}>
          {Icon && <Icon className="h-5 w-5" />}
        </div>
        {delta ? (
          <StatusBadge variant={status === 'warning' ? 'warning' : status === 'critical' ? 'critical' : 'normal'} dot={false}>
            {delta}
          </StatusBadge>
        ) : showSampleTag ? (
          <StatusBadge variant="demo" dot={false}>Sample</StatusBadge>
        ) : null}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium tracking-wide text-slate-400">{title}</p>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            {isNumeric ? <AnimatedNumber value={value} decimals={decimals} /> : value}
          </span>
          {unit && <span className="text-sm font-medium text-slate-400">{unit}</span>}
        </div>
        {description && <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{description}</p>}
      </div>

      {typeof progress === 'number' && (
        <div className="mt-3.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', style.bar)}
              style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
            />
          </div>
        </div>
      )}
    </GlassCard>
  )
}
