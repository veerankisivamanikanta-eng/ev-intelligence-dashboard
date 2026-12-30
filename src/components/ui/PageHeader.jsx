import { StatusBadge } from './StatusBadge'

export function PageHeader({ title, subtitle, badgeText = 'Demonstration Data', actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50 sm:text-[28px]">
            {title}
          </h1>
          {badgeText && <StatusBadge variant="demo">{badgeText}</StatusBadge>}
        </div>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
