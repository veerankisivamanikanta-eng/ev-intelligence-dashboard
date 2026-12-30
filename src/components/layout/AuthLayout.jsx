import { motion } from 'framer-motion'
import { BatteryCharging, BrainCircuit, Info, ShieldCheck } from 'lucide-react'
import heroEvImg from '../../assets/hero-ev.jpg'
import { Battery3D } from '../three/Battery3D'
import { StatusBadge } from '../ui/StatusBadge'

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-teal-500/20 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
        <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
          <path
            d="M16 3L27 7.5V16C27 22.8 22.3 28.4 16 30.5C9.7 28.4 5 22.8 5 16V7.5L16 3Z"
            fill="#0a1a35"
            stroke="#22d3ee"
            strokeWidth="1.8"
          />
          <path d="M18 9L11.5 17.5H16L14 24L20.5 15.5H16L18 9Z" fill="#38bdf8" />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="font-display text-sm font-bold tracking-wider text-slate-50">
          EV INTELLIGENCE
        </p>
        <p className="truncate text-[10px] leading-tight text-cyan-300/85">
          AI-Powered Battery Management &amp; Cybersecurity
        </p>
      </div>
    </div>
  )
}

export function AuthLayout({ children, footerNotice }) {
  return (
    <div className="ev-grid-bg min-h-[100svh] w-full bg-[#050b18] text-slate-100">
      <div className="grid min-h-[100svh] w-full grid-cols-1 lg:grid-cols-12">
        {/* LEFT VISUAL SECTION */}
        <section className="relative flex flex-col justify-between gap-4 overflow-hidden border-b border-slate-800/80 bg-[#060f23] p-5 sm:p-7 lg:col-span-7 lg:min-h-[100svh] lg:border-r lg:border-b-0 lg:px-9 lg:py-6 xl:px-12 xl:py-8">
          <img
            src={heroEvImg}
            alt="Futuristic electric vehicle in dark navy studio"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#040a18]/92 via-[#061126]/78 to-[#051a2e]/72"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.12, 1], opacity: [0.22, 0.34, 0.22] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-cyan-500 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.15, 1], opacity: [0.18, 0.3, 0.18] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 rounded-full bg-blue-600 blur-3xl"
          />

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative z-10 flex flex-wrap items-center justify-between gap-2"
          >
            <StatusBadge variant="info">Next-Gen EV Intelligence Platform</StatusBadge>
            <span className="hidden rounded-full border border-slate-700/70 bg-slate-900/65 px-2.5 py-0.5 text-[11px] text-slate-300 backdrop-blur-md sm:inline-block">
              Frontend Auth Preview
            </span>
          </motion.div>

          <div className="relative z-10 my-2 flex flex-col justify-center lg:my-auto">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06 }}
              className="max-w-xl"
            >
              <h1 className="font-display text-2xl font-bold tracking-tight text-gradient-ev sm:text-3xl xl:text-[40px] xl:leading-[1.12]">
                Intelligence That Powers Electric Mobility
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Smart battery monitoring, AI-driven state-of-charge and degradation insights, optimized charging schedules, and cybersecurity anomaly detection.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.14 }}
              className="relative mt-4 max-w-xl overflow-hidden rounded-2xl border border-cyan-400/25 bg-[radial-gradient(circle_at_50%_45%,rgba(6,182,212,0.16),rgba(5,12,26,0.78)_74%)] shadow-[0_18px_48px_rgba(2,8,22,0.62)] backdrop-blur-md xl:max-w-2xl"
            >
              <Battery3D soc={82.4} tempC={30.2} isCharging height={220} />
              <div className="animate-energy-flow h-1 w-full" aria-hidden="true" />

              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute top-3 right-3 hidden items-center gap-2 rounded-lg border border-cyan-400/30 bg-[#061228]/85 px-2.5 py-1.5 text-[10px] backdrop-blur-md sm:flex"
              >
                <BatteryCharging className="h-3.5 w-3.5 text-cyan-300" />
                <div>
                  <p className="font-semibold text-slate-100">Smart BMS</p>
                  <p className="text-[9px] text-cyan-300">SOC • SOH • Thermal</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                className="pointer-events-none absolute bottom-4 left-3 hidden items-center gap-2 rounded-lg border border-emerald-400/30 bg-[#061228]/85 px-2.5 py-1.5 text-[10px] backdrop-blur-md sm:flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                <div>
                  <p className="font-semibold text-slate-100">Cyber Shield</p>
                  <p className="text-[9px] text-emerald-300">Anomaly Monitor</p>
                </div>
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.22 }}
            className="relative z-10 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-[#071229]/75 px-3 py-2 backdrop-blur-md">
              <BatteryCharging className="h-4 w-4 shrink-0 text-cyan-400" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">Battery Telemetry</p>
                <p className="truncate text-[10px] text-slate-400">16-module pack view</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-[#071229]/75 px-3 py-2 backdrop-blur-md">
              <BrainCircuit className="h-4 w-4 shrink-0 text-violet-400" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">AI Forecasts</p>
                <p className="truncate text-[10px] text-slate-400">SOC, SOH &amp; RUL UI</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-[#071229]/75 px-3 py-2 backdrop-blur-md">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-400" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-100">Cybersecurity</p>
                <p className="truncate text-[10px] text-slate-400">CAN &amp; network alerts</p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* RIGHT FORM SECTION */}
        <section className="flex flex-col items-center justify-center px-5 py-6 sm:px-8 lg:col-span-5 lg:min-h-[100svh] lg:px-8 lg:py-5 xl:px-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="w-full max-w-[410px]"
          >
            <div className="mb-4">
              <BrandMark />
            </div>

            <div className="glass-panel rounded-2xl p-5 sm:p-6">{children}</div>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-[10.5px] leading-snug text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
              <span>
                {footerNotice ||
                  'Secured by EV Intelligence FastAPI backend with Argon2id hashing and PostgreSQL-backed JWT session revocation.'}
              </span>
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  )
}
