import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  BatteryCharging,
  BrainCircuit,
  Zap,
  ShieldCheck,
  BarChart3,
  Database,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react'
import { cn } from '../../utils/cn'

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/battery-monitoring', label: 'Battery Monitoring', icon: BatteryCharging },
  { to: '/ai-predictions', label: 'AI Predictions', icon: BrainCircuit },
  { to: '/smart-charging', label: 'Smart Charging', icon: Zap },
  { to: '/cybersecurity', label: 'Cybersecurity', icon: ShieldCheck },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/datasets', label: 'Dataset Information', icon: Database },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function BrandLogo({ collapsed }) {
  return (
    <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-teal-500/20 shadow-lg shadow-cyan-950/50">
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <path
            d="M16 3L27 7.5V16C27 22.8 22.3 28.4 16 30.5C9.7 28.4 5 22.8 5 16V7.5L16 3Z"
            fill="#0a1a35"
            stroke="#22d3ee"
            strokeWidth="1.8"
          />
          <path d="M18 9L11.5 17.5H16L14 24L20.5 15.5H16L18 9Z" fill="#38bdf8" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <p className="font-display truncate text-sm font-bold tracking-wider text-slate-50">
            EV INTELLIGENCE
          </p>
          <p className="truncate text-[10px] leading-tight text-cyan-300/80">
            AI-Powered Battery Management &amp; Cybersecurity
          </p>
        </div>
      )}
    </div>
  )
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#060f23]/95 backdrop-blur-xl">
      {/* Header */}
      <div
        className={cn(
          'flex h-[70px] shrink-0 items-center border-b border-slate-800/80 px-4',
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <BrandLogo collapsed={collapsed && !isMobile} />
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => isMobile && onCloseMobile()}
            title={collapsed && !isMobile ? label : undefined}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-cyan-400',
                collapsed && !isMobile && 'justify-center px-2',
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 via-blue-500/12 to-transparent text-cyan-200 ring-1 ring-cyan-400/35'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]"
                  />
                )}
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-300'
                  )}
                />
                {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom status + collapse toggle */}
      <div className="shrink-0 border-t border-slate-800/80 p-3">
        {(!collapsed || isMobile) && (
          <div className="mb-3 rounded-xl border border-cyan-500/20 bg-cyan-500/8 p-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              <span className="text-[11px] font-semibold tracking-wide text-cyan-200 uppercase">
                Frontend Demo Mode
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-400">
              Sample telemetry shown. Ready for API &amp; ML integration.
            </p>
          </div>
        )}

        {!isMobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200',
              collapsed && 'justify-center px-2'
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-slate-800/80 transition-[width] duration-300 lg:sticky lg:top-0 lg:block lg:h-dvh',
          collapsed ? 'lg:w-[78px]' : 'lg:w-[268px]'
        )}
      >
        {navContent(false)}
      </aside>

      {/* Mobile slide-in overlay drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="fixed inset-0 cursor-default bg-black/65 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-[min(280px,84vw)] border-r border-slate-800 shadow-2xl">
            {navContent(true)}
          </div>
        </div>
      )}
    </>
  )
}
