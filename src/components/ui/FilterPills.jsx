import { cn } from '../../utils/cn'

export function FilterPills({ options, value, onChange, ariaLabel = 'Filter options', className = '' }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-900/70 p-1',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400',
              active
                ? 'bg-cyan-500/20 text-cyan-200 shadow-sm ring-1 ring-cyan-400/40'
                : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
