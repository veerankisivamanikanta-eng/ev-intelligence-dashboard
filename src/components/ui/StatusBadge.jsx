import { cn } from '../../utils/cn'

const VARIANTS = {
  normal: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  success: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  warning: 'bg-amber-500/14 text-amber-300 border-amber-500/35',
  critical: 'bg-rose-500/14 text-rose-300 border-rose-500/35',
  info: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/30',
  demo: 'bg-blue-500/12 text-blue-300 border-blue-500/30',
  planned: 'bg-violet-500/14 text-violet-300 border-violet-500/30',
}

const DOT_COLORS = {
  normal: 'bg-emerald-400',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-rose-400',
  info: 'bg-cyan-400',
  demo: 'bg-blue-400',
  planned: 'bg-violet-400',
}

export function StatusBadge({ variant = 'info', children, dot = true, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.info,
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', DOT_COLORS[variant] || DOT_COLORS.info)} />}
      {children}
    </span>
  )
}
