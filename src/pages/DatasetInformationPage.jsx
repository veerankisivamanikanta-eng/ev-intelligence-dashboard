import { useCallback, useEffect, useState } from 'react'
import {
  Database,
  UploadCloud,
  FileSpreadsheet,
  Info,
  Layers,
  Eye,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Loader2,
  FolderOpen,
} from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { GlassCard } from '../components/ui/GlassCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { Modal } from '../components/ui/Modal'
import { authFetch } from '../utils/authService'

const TASK_LABELS = [
  { key: 'soc', label: 'SOC' },
  { key: 'soh', label: 'SOH' },
  { key: 'rul', label: 'RUL' },
  { key: 'charging', label: 'Charging' },
]

function statusBadgeProps(status) {
  if (status === 'processed') {
    return { variant: 'success', label: 'Processed (Historical)' }
  }
  if (status === 'raw_files_present_not_processed') {
    return { variant: 'warning', label: 'Raw Files Found — Pending Run' }
  }
  return { variant: 'planned', label: 'Awaiting Raw Data' }
}

function taskPillClass(support) {
  if (support === 'supported') {
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
  }
  if (support === 'conditional') {
    return 'border-amber-500/35 bg-amber-500/12 text-amber-300'
  }
  return 'border-slate-700 bg-slate-800/70 text-slate-400 line-through decoration-slate-500/60'
}

function taskLabelText(support) {
  if (support === 'supported') return 'Supported'
  if (support === 'conditional') return 'Conditional'
  return 'Not Supported'
}

export function DatasetInformationPage() {
  const [payload, setPayload] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDataset, setSelectedDataset] = useState(null)
  const [edaReport, setEdaReport] = useState(null)
  const [edaLoading, setEdaLoading] = useState(false)
  const [stagedFile, setStagedFile] = useState(null)

  const loadDatasets = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await authFetch('/api/datasets')
      if (!res.ok) {
        throw new Error(`Failed to fetch datasets (${res.status}).`)
      }
      const data = await res.json()
      setPayload(data)
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch'
          ? 'Unable to reach the FastAPI backend to load live dataset status.'
          : err?.message || 'Unable to load dataset information.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDatasets()
  }, [loadDatasets])

  const openDatasetModal = async (ds) => {
    setSelectedDataset(ds)
    setEdaReport(null)
    if (!ds.has_eda_report) return

    setEdaLoading(true)
    try {
      const res = await authFetch(`/api/datasets/${encodeURIComponent(ds.id)}/report`)
      if (res.ok) {
        setEdaReport(await res.json())
      }
    } catch {
      setEdaReport(null)
    } finally {
      setEdaLoading(false)
    }
  }

  const handleFileSelect = (file) => {
    if (!file) return
    setStagedFile({
      name: file.name,
      sizeKb: (file.size / 1024).toFixed(1),
      type: file.type || 'Unrecognized MIME',
    })
  }

  const summary = payload?.summary
  const datasets = payload?.datasets || []

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Dataset Information"
        subtitle="Live backend registry of candidate real-world Kaggle battery datasets, leakage-safe split rules, and processing status."
        badgeText={summary?.processed_count > 0 ? `${summary.processed_count} Processed` : 'Historical Data Registry'}
        actions={
          <button
            type="button"
            onClick={loadDatasets}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        }
      />

      {/* Historical Data & Simulated Replay Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-sm text-cyan-50">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
        <div className="space-y-1">
          <p className="font-semibold text-cyan-100">Historical Recorded Datasets Only</p>
          <p className="text-xs leading-relaxed text-cyan-100/90 sm:text-[13px]">
            {payload?.historical_data_notice ||
              'All datasets below are historical recorded or benchmark datasets. Any future dashboard playback using test records will be explicitly labelled as Simulated Replay, not actual live EV telemetry.'}
          </p>
          <p className="text-[11px] text-cyan-200/75">
            No fabricated records, measurements, or labels are generated. Raw files are stored locally under <code className="font-mono text-cyan-200">datasets/raw/</code> and excluded from Git.
          </p>
        </div>
      </div>

      {/* Live Summary Strip */}
      {summary && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <GlassCard className="p-4">
            <p className="text-[11px] text-slate-400">Registered Datasets</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-50 tabular-nums">
              {summary.total_registered}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-[11px] text-slate-400">Processed</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-300 tabular-nums">
              {summary.processed_count}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-[11px] text-slate-400">Awaiting Raw Files</p>
            <p className="mt-1 font-display text-2xl font-bold text-violet-300 tabular-nums">
              {summary.awaiting_raw_data_count}
            </p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-[11px] text-slate-400">Verified Clean Rows</p>
            <p className="mt-1 font-display text-2xl font-bold text-cyan-300 tabular-nums">
              {summary.total_clean_rows.toLocaleString()}
            </p>
          </GlassCard>
        </section>
      )}

      {/* Loading / Error states */}
      {loading && !payload && (
        <GlassCard className="flex items-center justify-center gap-3 py-12 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          <span>Loading live dataset registry from FastAPI backend...</span>
        </GlassCard>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/12 p-4 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-rose-100">Dataset API Unavailable</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Live Dataset Cards */}
      {datasets.length > 0 && (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {datasets.map((ds) => {
            const badge = statusBadgeProps(ds.status)
            return (
              <GlassCard key={ds.id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/14 text-blue-300">
                      <Database className="h-5 w-5" />
                    </div>
                    <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>
                  </div>

                  <p className="mt-3 text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
                    {ds.data_nature}
                  </p>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-50">
                    {ds.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{ds.description}</p>

                  {/* Task Support Matrix */}
                  <div className="mt-3.5">
                    <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      Task Support Matrix
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TASK_LABELS.map(({ key, label }) => {
                        const support = ds.task_support?.[key] || 'not_supported'
                        return (
                          <span
                            key={key}
                            title={ds.task_notes?.[key] || ''}
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${taskPillClass(support)}`}
                          >
                            {label}: {taskLabelText(support)}
                          </span>
                        )
                      })}
                    </div>
                  </div>

                  {/* Verified metadata box */}
                  <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Kaggle Source</span>
                      <a
                        href={ds.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200 hover:underline"
                      >
                        <span className="max-w-[190px] truncate">{ds.author_slug}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Raw Files Found</span>
                      <span className="font-medium tabular-nums text-slate-200">
                        {ds.raw_files_found}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Rows (Raw / Clean)</span>
                      <span className="font-medium tabular-nums text-slate-200">
                        {ds.rows_raw !== null && ds.rows_clean !== null
                          ? `${ds.rows_raw.toLocaleString()} / ${ds.rows_clean.toLocaleString()}`
                          : 'Pending raw files'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Formats</span>
                      <span className="font-mono text-[11px] text-cyan-300">
                        {ds.supported_formats.join(', ')}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="shrink-0 text-slate-400">Split Rule</span>
                      <span className="text-right text-[11px] text-slate-300">
                        {ds.split_method_used || ds.split_strategy}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openDatasetModal(ds)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{ds.has_eda_report ? 'View Schema & EDA' : 'View Schema & Setup'}</span>
                  </button>
                </div>
              </GlassCard>
            )
          })}
        </section>
      )}

      {/* Future Dataset Upload UI Design (Frontend Only) */}
      <GlassCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Dataset Upload Interface (UI Preview Only)
            </h3>
            <p className="text-xs text-slate-400">
              Place downloaded Kaggle archives directly into <code className="font-mono text-cyan-300">datasets/raw/&lt;dataset_id&gt;/</code> and run the Python pipeline. Dropping a file here only previews local metadata.
            </p>
          </div>
          <StatusBadge variant="demo">Local Preview Only</StatusBadge>
        </div>

        <label
          htmlFor="dataset-preview-input"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            handleFileSelect(e.dataTransfer.files?.[0])
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700/80 bg-slate-900/45 px-6 py-8 text-center transition hover:border-cyan-400/55 hover:bg-cyan-500/5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/12 text-cyan-300">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="mt-2.5 text-sm font-medium text-slate-100">
            Drop a CSV, MAT, Parquet, or JSON dataset file to inspect metadata locally
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Files never leave your browser in this preview widget.
          </p>
          <input
            id="dataset-preview-input"
            type="file"
            accept=".csv,.json,.parquet,.mat,.tsv,.txt"
            className="sr-only"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />
          <span className="mt-3 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-xs font-medium text-cyan-200">
            Browse Local File
          </span>
        </label>

        {stagedFile && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/8 px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 text-cyan-300" />
              <div>
                <p className="font-semibold text-slate-100">{stagedFile.name}</p>
                <p className="text-[11px] text-slate-400">
                  {stagedFile.sizeKb} KB • {stagedFile.type} • Not uploaded
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStagedFile(null)}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
            >
              Clear
            </button>
          </div>
        )}
      </GlassCard>

      {/* Schema & Real EDA Modal */}
      <Modal
        open={Boolean(selectedDataset)}
        onClose={() => {
          setSelectedDataset(null)
          setEdaReport(null)
        }}
        title={selectedDataset?.name || ''}
        subtitle={selectedDataset ? `${selectedDataset.data_nature} • ${selectedDataset.source}` : ''}
        size="lg"
      >
        {selectedDataset && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant={statusBadgeProps(selectedDataset.status).variant}>
                {statusBadgeProps(selectedDataset.status).label}
              </StatusBadge>
              <StatusBadge variant="info" dot={false}>Historical Data</StatusBadge>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <FolderOpen className="h-3.5 w-3.5 text-cyan-400" />
                <span>Local Raw Data Directory</span>
              </div>
              <code className="mt-1 block font-mono text-[11px] text-cyan-300">
                {selectedDataset.local_raw_dir}
              </code>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {selectedDataset.documented_columns_note}
              </p>
            </div>

            {/* Task Notes */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-200">Task Compatibility Notes</p>
              <div className="space-y-1.5 text-xs">
                {TASK_LABELS.map(({ key, label }) => (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-800 bg-slate-900/55 px-3 py-2 text-slate-300"
                  >
                    <span className="font-semibold text-slate-100">{label}:</span>{' '}
                    <span>{selectedDataset.task_notes?.[key]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Detected Columns (if processed) OR Expected Columns */}
            {edaLoading ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                <span>Loading generated EDA report...</span>
              </div>
            ) : edaReport ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-emerald-300">
                  Actual Verified Columns ({edaReport.eda_raw.column_count} columns • {edaReport.eda_raw.row_count.toLocaleString()} raw rows • {edaReport.eda_raw.duplicate_rows} duplicates)
                </p>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-900 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Column</th>
                        <th className="px-3 py-2">Dtype</th>
                        <th className="px-3 py-2 text-right">Missing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {edaReport.eda_raw.columns.map((c) => (
                        <tr key={c.name}>
                          <td className="px-3 py-1.5 font-mono text-cyan-200">{c.name}</td>
                          <td className="px-3 py-1.5 text-slate-300">{c.dtype}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-slate-400">
                            {c.missing_count} ({c.missing_pct}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Layers className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Documented Expected Columns (Unverified Until Raw Download)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDataset.expected_columns.map((col) => (
                    <span
                      key={col}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
              <span className="text-slate-400">Target Columns: </span>
              <code className="font-mono font-semibold text-teal-300">
                {selectedDataset.target_columns.join(', ')}
              </code>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
