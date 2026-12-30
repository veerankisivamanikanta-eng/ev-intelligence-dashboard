import { GlassCard } from './GlassCard'
import { cn } from '../../utils/cn'

export function ChartCard({ title, subtitle, rightSlot, height = 270, children, className = '' }) {
  return (
    <GlassCard className={cn('flex flex-col', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-100">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
      </div>
      <div className="w-full min-w-0" style={{ height }}>
        {children}
      </div>
    </GlassCard>
  )
}
