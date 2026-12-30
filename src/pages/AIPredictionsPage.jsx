import { useCallback, useEffect, useState } from 'react'
import {
  BrainCircuit,
  Info,
  RefreshCw,
  AlertCircle,
  Loader2,
  Play,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { GlassCard } from '../components/ui/GlassCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { DataTable } from '../components/ui/DataTable'
import { Modal } from '../components/ui/Modal'
import { authFetch } from '../utils/authService'

const TASK_ORDER = ['soc', 'soh', 'rul']

export function AIPredictionsPage() {
  const [statusPayload, setStatusPayload] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedModel, setSelectedModel] = useState(null)

  // Live inference state
  const [activeTask, setActiveTask] = useState('soh')
  const [featureInputs, setFeatureInputs] = useState({})
  const [predicting, setPredicting] = useState(false)
  const [predictionResult, setPredictionResult] = useState(null)
  const [predictionError, setPredictionError] = useState('')

  const loadStatus = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await authFetch('/api/predictions/status')
      if (!res.ok) {
        throw new Error(`Failed to fetch model status (${res.status}).`)
      }
      const data = await res.json()
      setStatusPayload(data)
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch'
          ? 'Unable to reach the FastAPI backend for model status.'
          : err?.message || 'Unable to load model status.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const modelsList = TASK_ORDER.map((taskKey) => {
    const m = statusPayload?.models?.[taskKey]
    return (
      m || {
        task: taskKey,
        display_name: taskKey.toUpperCase(),
        status: 'not_trained',
        reason: 'Pending backend model status.',
        test_metrics: null,
        features: [],
      }
    )
  })

  const currentModel = modelsList.find((m) => m.task === activeTask) || modelsList[0]

  const handleTaskSwitch = (taskKey) => {
    setActiveTask(taskKey)
    setPredictionResult(null)
    setPredictionError('')
    const targetModel = statusPayload?.models?.[taskKey]
    if (targetModel?.feature_ranges) {
      const defaults = {}
      Object.entries(targetModel.feature_ranges).forEach(([k, range]) => {
        defaults[k] = String(range.median ?? '')
      })
      setFeatureInputs(defaults)
    } else {
      setFeatureInputs({})
    }
  }

  const handleRunInference = async (e) => {
    e.preventDefault()
    setPredictionError('')
    setPredictionResult(null)
    setPredicting(true)

    try {
      const parsedFeatures = {}
      if (currentModel.features?.length) {
        for (const col of currentModel.features) {
          const val = Number(featureInputs[col])
          if (!Number.isFinite(val)) {
            throw new Error(`Please enter a valid number for '${col}'.`)
          }
          parsedFeatures[col] = val
        }
      }

      const res = await authFetch(`/api/predictions/${activeTask}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features: parsedFeatures }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.detail || `Prediction request failed (${res.status}).`)
      }
      setPredictionResult(data)
    } catch (err) {
      setPredictionError(err?.message || 'Unable to execute prediction.')
    } finally {
      setPredicting(false)
    }
  }

  const trainedCount = statusPayload?.trained_count ?? 0

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="AI Predictions"
        subtitle="Live backend status, actual held-out evaluation metrics (MAE, RMSE, R²), and real inference for SOC, SOH, and RUL models."
        badgeText={trainedCount > 0 ? `${trainedCount}/3 Trained` : 'No Trained Models Yet'}
        actions={
          <button
            type="button"
            onClick={loadStatus}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        }
      />

      {/* Honesty / Integrity Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4 text-xs text-violet-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
        <p className="leading-relaxed">
          {trainedCount > 0 ? (
            <>
              <strong className="font-semibold">Real Trained Artifacts Loaded:</strong> Metrics below are actual held-out test evaluations recorded by <code className="font-mono text-cyan-200">python -m app.ml.model_trainer</code> on historical datasets. No invented accuracy scores are displayed.
            </>
          ) : (
            <>
              <strong className="font-semibold">No Invented Model Metrics Shown:</strong> None of the SOC, SOH, or RUL models have been trained yet because real Kaggle raw datasets have not been placed in <code className="font-mono text-cyan-200">datasets/raw/</code>. Place the real datasets, run <code className="font-mono text-cyan-200">python -m app.ml.run_pipeline</code>, then run <code className="font-mono text-cyan-200">python -m app.ml.model_trainer</code> to populate real evaluation metrics.
            </>
          )}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/12 p-4 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Model Evaluation Cards */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Model Performance (Actual Held-Out Test Metrics)
            </h2>
            <p className="text-xs text-slate-400">
              MAE, RMSE, and R² are displayed strictly from verified training metadata — never placeholder values.
            </p>
          </div>
          {statusPayload?.last_training_run_at && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              Last run: {new Date(statusPayload.last_training_run_at).toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {modelsList.map((m) => {
            const isTrained = m.status === 'trained'
            const metrics = m.test_metrics
            return (
              <GlassCard key={m.task} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
                      <BrainCircuit className="h-4 w-4" />
                    </div>
                    <StatusBadge variant={isTrained ? 'success' : 'planned'}>
                      {isTrained ? 'Trained' : 'Not Trained'}
                    </StatusBadge>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
                    {m.display_name}
                  </h3>
                  <p className="text-xs text-cyan-300/90">
                    {isTrained ? `${m.model_name} • ${m.dataset_id}` : 'Awaiting prepared dataset'}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-center">
                      <p className="text-[10px] text-slate-400">MAE</p>
                      <p className="font-display text-sm font-bold text-slate-50 tabular-nums">
                        {isTrained && metrics ? metrics.mae : '—'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-center">
                      <p className="text-[10px] text-slate-400">RMSE</p>
                      <p className="font-display text-sm font-bold text-slate-50 tabular-nums">
                        {isTrained && metrics ? metrics.rmse : '—'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-center">
                      <p className="text-[10px] text-slate-400">R² Score</p>
                      <p className="font-display text-sm font-bold text-teal-300 tabular-nums">
                        {isTrained && metrics ? metrics.r2 : '—'}
                      </p>
                    </div>
                  </div>

                  {!isTrained && m.reason && (
                    <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{m.reason}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedModel(m)}
                  className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-900/60 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
                >
                  {isTrained ? 'Inspect Metrics & Comparison' : 'View Training Requirements'}
                </button>
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* Live Inference Panel */}
      <GlassCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Live Model Inference
            </h3>
            <p className="text-xs text-slate-400">
              Calls <code className="font-mono text-cyan-300">POST /api/predictions/{activeTask}</code> on the FastAPI backend.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-700/70 bg-slate-900/70 p-1">
            {TASK_ORDER.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTaskSwitch(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition ${
                  activeTask === t
                    ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleRunInference} className="space-y-4">
          {currentModel.status === 'trained' && currentModel.features?.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {currentModel.features.map((col) => {
                const range = currentModel.feature_ranges?.[col]
                return (
                  <div key={col}>
                    <label
                      htmlFor={`feat-${col}`}
                      className="mb-1 block font-mono text-[11px] font-medium text-slate-300"
                    >
                      {col}
                      {range ? (
                        <span className="ml-1 font-sans text-[10px] text-slate-500">
                          ({range.min}–{range.max})
                        </span>
                      ) : null}
                    </label>
                    <input
                      id={`feat-${col}`}
                      type="number"
                      step="any"
                      value={featureInputs[col] ?? ''}
                      onChange={(e) =>
                        setFeatureInputs((prev) => ({ ...prev, [col]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
              The <strong className="uppercase text-cyan-300">{activeTask}</strong> model is not trained yet. You can still test the endpoint below to confirm the backend honestly responds with <code className="font-mono text-amber-300">503 Service Unavailable</code> instead of returning a fake prediction.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={predicting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-950/40 transition hover:brightness-110 disabled:opacity-60"
            >
              {predicting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{predicting ? 'Running Inference...' : `Request ${activeTask.toUpperCase()} Prediction`}</span>
            </button>
          </div>
        </form>

        {predictionError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{predictionError}</span>
          </div>
        )}

        {predictionResult && (
          <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>Real Backend Prediction ({predictionResult.model_name})</span>
              </div>
              <StatusBadge variant="success" dot={false}>
                Dataset: {predictionResult.dataset_id}
              </StatusBadge>
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-slate-50 tabular-nums">
              {predictionResult.prediction}{' '}
              <span className="text-base font-normal text-cyan-300">{predictionResult.unit}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-300">{predictionResult.disclaimer}</p>
          </div>
        )}
      </GlassCard>

      {/* Model Registry Table */}
      <GlassCard>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Model Registry &amp; Readiness
          </h3>
          <StatusBadge variant="info" dot={false}>Live Backend Metadata</StatusBadge>
        </div>
        <DataTable
          caption="Model information and actual training status"
          onRowClick={(row) => setSelectedModel(row)}
          columns={[
            { key: 'display_name', label: 'Prediction Model', sortable: true },
            {
              key: 'model_name',
              label: 'Selected Algorithm',
              render: (r) => r.model_name || 'Pending training',
            },
            {
              key: 'dataset_id',
              label: 'Training Dataset',
              render: (r) => r.dataset_id || 'Awaiting raw files',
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
          rows={modelsList}
        />
      </GlassCard>

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedModel)}
        onClose={() => setSelectedModel(null)}
        title={selectedModel?.display_name || ''}
        subtitle={
          selectedModel?.status === 'trained'
            ? `${selectedModel.model_name} • CV: ${selectedModel.cv_strategy}`
            : 'Model not yet trained'
        }
        size="lg"
      >
        {selectedModel && selectedModel.status === 'trained' ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
                <p className="text-slate-400">Test MAE</p>
                <p className="mt-1 font-display text-lg font-bold text-slate-50">
                  {selectedModel.test_metrics?.mae}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
                <p className="text-slate-400">Test RMSE</p>
                <p className="mt-1 font-display text-lg font-bold text-slate-50">
                  {selectedModel.test_metrics?.rmse}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
                <p className="text-slate-400">Test R²</p>
                <p className="mt-1 font-display text-lg font-bold text-teal-300">
                  {selectedModel.test_metrics?.r2}
                </p>
              </div>
            </div>

            {selectedModel.algorithm_comparison?.length > 0 && (
              <div>
                <p className="mb-2 font-semibold text-slate-200">
                  Cross-Validation Algorithm Comparison (lower RMSE is better)
                </p>
                <div className="overflow-hidden rounded-xl border border-slate-800">
                  <table className="w-full text-left">
                    <thead className="bg-slate-900 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Algorithm</th>
                        <th className="px-3 py-2 text-right">CV RMSE</th>
                        <th className="px-3 py-2">Best Parameters</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {selectedModel.algorithm_comparison.map((row) => (
                        <tr key={row.algorithm}>
                          <td className="px-3 py-2 font-medium text-cyan-200">{row.algorithm}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-100">
                            {row.cv_rmse}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-400">
                            {JSON.stringify(row.best_params)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div>
              <p className="mb-1.5 font-semibold text-slate-200">Features Used</p>
              <div className="flex flex-wrap gap-1.5">
                {selectedModel.features.map((f) => (
                  <span
                    key={f}
                    className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-200"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          selectedModel && (
            <div className="space-y-3 text-xs text-slate-300">
              <p>{selectedModel.reason}</p>
              {selectedModel.note && (
                <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-slate-300">
                  {selectedModel.note}
                </p>
              )}
              <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-3">
                <p className="font-semibold text-cyan-200">Training Commands (Windows PowerShell)</p>
                <code className="mt-1.5 block font-mono text-[11px] text-slate-200">
                  cd C:\ev-intelligence-dashboard\backend<br />
                  .\.venv\Scripts\python.exe -m app.ml.run_pipeline<br />
                  .\.venv\Scripts\python.exe -m app.ml.model_trainer
                </code>
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  )
}
