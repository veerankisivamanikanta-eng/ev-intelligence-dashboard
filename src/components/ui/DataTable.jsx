import { useMemo, useState, useId } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '../../utils/cn'

/**
 * Semantic responsive & sortable table following Modern Web Guidance:
 * - Wrap in scrollable role="region" with aria-labelledby and tabindex="0".
 * - Container queries transform rows into stacked cards on narrow screens.
 */
export function DataTable({
  caption,
  columns,
  rows,
  rowKey = (r, i) => r.id ?? i,
  onRowClick,
  emptyMessage = 'No matching records found.',
  maxHeight = '420px',
}) {
  const captionId = useId()
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' })

  const handleSort = (col) => {
    if (!col.sortable) return
    setSortConfig((prev) => {
      if (prev.key !== col.key) return { key: col.key, dir: 'asc' }
      return { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
    })
  }

  const sortedRows = useMemo(() => {
    if (!sortConfig.key) return rows
    const col = columns.find((c) => c.key === sortConfig.key)
    return [...rows].sort((a, b) => {
      const av = col?.sortValue ? col.sortValue(a) : a[sortConfig.key]
      const bv = col?.sortValue ? col.sortValue(b) : b[sortConfig.key]
      if (av === bv) return 0
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true })
      return sortConfig.dir === 'asc' ? cmp : -cmp
    })
  }, [rows, sortConfig, columns])

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="ev-table-wrapper rounded-xl border border-slate-800/80 bg-[#081225]/65 focus-visible:outline-2 focus-visible:outline-cyan-400"
      style={{ maxBlockSize: maxHeight }}
    >
      <table className="ev-table ev-table-responsive text-left text-sm">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead className="bg-[#0d1a34] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          <tr>
            {columns.map((col) => {
              const isSorted = sortConfig.key === col.key
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'border-b border-slate-800 px-4 py-3 whitespace-nowrap',
                    col.align === 'right' && 'text-right'
                  )}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col)}
                      className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-cyan-300"
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortConfig.dir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-cyan-400" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-cyan-400" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {sortedRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-slate-400">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sortedRows.map((row, idx) => (
              <tr
                key={rowKey(row, idx)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'transition-colors hover:bg-slate-800/45',
                  onRowClick && 'cursor-pointer'
                )}
              >
                {columns.map((col, cIdx) => {
                  const content = col.render ? col.render(row) : row[col.key]
                  const CellTag = cIdx === 0 ? 'th' : 'td'
                  return (
                    <CellTag
                      key={col.key}
                      scope={cIdx === 0 ? 'row' : undefined}
                      data-label={col.label}
                      className={cn(
                        'px-4 py-3 text-[13px] text-slate-200',
                        cIdx === 0 && 'font-medium text-slate-100',
                        col.align === 'right' && 'text-right'
                      )}
                    >
                      {content}
                    </CellTag>
                  )
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
