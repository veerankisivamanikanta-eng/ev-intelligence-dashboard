export function CustomTooltip({ active, payload, label, unitMap = {}, labelFormatter }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#081226]/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      <p className="mb-1.5 font-semibold text-slate-100">
        {labelFormatter ? labelFormatter(label) : label}
      </p>
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = entry.value
          if (val === null || val === undefined) return null
          const unit = unitMap[entry.dataKey] ?? ''
          return (
            <div key={`${entry.dataKey}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-slate-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color || entry.stroke || '#22d3ee' }}
                />
                {entry.name}
              </span>
              <span className="font-semibold tabular-nums text-slate-50">
                {typeof val === 'number' ? val.toFixed(1) : val}
                {unit}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
