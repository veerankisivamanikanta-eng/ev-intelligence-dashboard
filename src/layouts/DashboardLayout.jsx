import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Info } from 'lucide-react'
import { Sidebar } from '../components/layout/Sidebar'
import { Navbar } from '../components/layout/Navbar'
import { useNotifications } from '../hooks/useNotifications'
import { usePreferences } from '../hooks/usePreferences'

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications()
  const { preferences } = usePreferences()

  return (
    <div className="ev-grid-bg flex min-h-dvh w-full">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenMobile={() => setMobileOpen(true)}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={markAsRead}
          onMarkAllRead={markAllAsRead}
          onClearAll={clearAll}
        />

        {preferences.appearance.showDemoBanner && (
          <div className="border-b border-cyan-500/20 bg-cyan-500/8 px-4 py-2 sm:px-6">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 text-xs text-cyan-200/90">
              <Info className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
              <span>
                <strong className="font-semibold text-cyan-100">Frontend Demonstration Mode:</strong> All metrics, charts, AI predictions, and security events shown are sample demonstration data — not live vehicle telemetry or connected ML models.
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={preferences.appearance.animations ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={preferences.appearance.animations ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="border-t border-slate-800/70 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 sm:text-left">
          <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-2 sm:flex-row">
            <span>
              EV Intelligence — AI-Powered Smart EV Battery Management &amp; Cybersecurity Monitoring System
            </span>
            <span>Frontend-Only Phase • Sample Demonstration Data</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
