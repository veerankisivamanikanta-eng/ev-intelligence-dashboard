import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CheckCheck,
  Menu,
  Search,
  Trash2,
  User,
  AlertTriangle,
  Info,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  LogOut,
  Settings,
} from 'lucide-react'
import { NAV_ITEMS } from './Sidebar'
import { usePreferences } from '../../hooks/usePreferences'
import { useAuth } from '../../hooks/useAuth'
import { Modal } from '../ui/Modal'
import { SECURITY_EVENTS } from '../../data/cybersecurityData'
import { PLANNED_DATASETS } from '../../data/datasetsData'
import { cn } from '../../utils/cn'

export function Navbar({ onOpenMobile, notifications, unreadCount, onMarkRead, onMarkAllRead, onClearAll }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { preferences } = usePreferences()
  const { user, logout } = useAuth()
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const currentNav = NAV_ITEMS.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)))
  const pageTitle = currentNav?.label ?? 'Overview'

  // Close notification & profile popovers on outside click / Escape
  useEffect(() => {
    if (!notifOpen && !profileOpen) return
    const onClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [notifOpen, profileOpen])

  // Keyboard shortcut Ctrl/Cmd + K for quick search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pages = NAV_ITEMS.map((item) => ({
      id: item.to,
      type: 'Page',
      title: item.label,
      subtitle: `Navigate to ${item.label}`,
      to: item.to,
    }))
    const events = SECURITY_EVENTS.slice(0, 5).map((ev) => ({
      id: ev.id,
      type: 'Security Event',
      title: `${ev.id} — ${ev.eventType}`,
      subtitle: `${ev.source} • ${ev.severity} (sample)`,
      to: '/cybersecurity',
    }))
    const datasets = PLANNED_DATASETS.map((ds) => ({
      id: ds.id,
      type: 'Dataset',
      title: ds.name,
      subtitle: ds.status,
      to: '/datasets',
    }))
    const all = [...pages, ...events, ...datasets]
    if (!q) return pages
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
    )
  }, [query])

  const displayName = user?.fullName || preferences.profile.name
  const displayRole = user?.role || preferences.profile.role
  const displayEmail = user?.email || preferences.profile.email

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[70px] shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#060e20]/82 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300 transition hover:border-cyan-500/40 hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display truncate text-base font-semibold text-slate-50 sm:text-lg">
              {pageTitle}
            </h2>
            <p className="hidden truncate text-[11px] text-slate-400 sm:block">
              Vehicle Profile: <span className="text-cyan-300">{preferences.profile.vehicleId}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-400 transition hover:border-cyan-500/40 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-400"
            aria-label="Search pages, events, and datasets"
          >
            <Search className="h-4 w-4 text-cyan-400" />
            <span className="hidden md:inline">Search dashboard...</span>
            <kbd className="hidden rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 xl:inline">
              Ctrl K
            </kbd>
          </button>

          {/* System status pill */}
          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-medium text-emerald-300 md:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span>Demo UI Active</span>
          </div>

          {/* Notifications dropdown */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 transition hover:border-cyan-500/40 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-500 px-1 text-[10px] font-bold text-slate-950">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[min(340px,90vw)] overflow-hidden rounded-2xl border border-slate-700/70 bg-[#0a152b]/98 shadow-2xl shadow-black/60 backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-100">Notifications</p>
                    <p className="text-[11px] text-slate-400">Sample alerts &amp; status updates</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        title="Mark all as read"
                        className="rounded-lg p-1.5 text-cyan-300 hover:bg-slate-800"
                      >
                        <CheckCheck className="h-4 w-4" />
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearAll}
                        title="Clear all"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-72 divide-y divide-slate-800/70 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-xs text-slate-400">All caught up — no sample alerts.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkRead(n.id)
                          setNotifOpen(false)
                          if (n.route) navigate(n.route)
                        }}
                        className={cn(
                          'flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-800/50',
                          !n.read && 'bg-cyan-500/5'
                        )}
                      >
                        <span className="mt-0.5 shrink-0">
                          {n.type === 'warning' ? (
                            <AlertTriangle className="h-4 w-4 text-amber-400" />
                          ) : n.type === 'success' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Info className="h-4 w-4 text-cyan-400" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-medium text-slate-100">{n.title}</p>
                            {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{n.message}</p>
                          <p className="mt-1 text-[10px] text-slate-500">{n.time}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile dropdown menu with Settings & Logout */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev)
                setNotifOpen(false)
              }}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label="Open profile menu"
              className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 py-1.5 pr-2.5 pl-1.5 transition hover:border-cyan-500/40 focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-[11px] font-bold text-white">
                {initials || <User className="h-3.5 w-3.5" />}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-medium leading-tight text-slate-100">{displayName}</p>
                <p className="text-[10px] leading-tight text-slate-400">{displayRole}</p>
              </div>
              <ChevronDown
                className={cn(
                  'hidden h-3.5 w-3.5 text-slate-400 transition-transform sm:block',
                  profileOpen && 'rotate-180 text-cyan-300'
                )}
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-700/70 bg-[#0a152b]/98 shadow-2xl shadow-black/60 backdrop-blur-xl"
              >
                <div className="border-b border-slate-800 px-4 py-3">
                  <p className="truncate text-xs font-semibold text-slate-100">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] text-cyan-300/90">
                    {displayEmail}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">Authenticated session</p>
                </div>
                <div className="p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false)
                      navigate('/settings')
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800/75 hover:text-cyan-200"
                  >
                    <Settings className="h-4 w-4 text-slate-400" />
                    <span>Profile &amp; Settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={loggingOut}
                    onClick={async () => {
                      setLoggingOut(true)
                      await logout()
                      setLoggingOut(false)
                      setProfileOpen(false)
                      navigate('/login', { replace: true })
                    }}
                    className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/12 hover:text-rose-200 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quick Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false)
          setQuery('')
        }}
        title="Quick Search"
        subtitle="Jump to pages, sample security events, or planned datasets"
        size="md"
      >
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-cyan-400" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type e.g. charging, SOC, anomaly, Kaggle..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900/90 py-2.5 pr-4 pl-10 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {searchResults.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No matches found for &ldquo;{query}&rdquo;</p>
          ) : (
            searchResults.map((res) => (
              <button
                key={`${res.type}-${res.id}`}
                type="button"
                onClick={() => {
                  setSearchOpen(false)
                  setQuery('')
                  navigate(res.to)
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-slate-800/75"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100">{res.title}</p>
                  <p className="truncate text-xs text-slate-400">{res.subtitle}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                    {res.type}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </div>
              </button>
            ))
          )}
        </div>
      </Modal>
    </>
  )
}
