import { useState } from 'react'
import { User, Palette, Bell, SlidersHorizontal, RotateCcw, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { GlassCard } from '../components/ui/GlassCard'
import { usePreferences } from '../hooks/usePreferences'
import { cn } from '../utils/cn'

const ACCENT_OPTIONS = [
  { id: 'cyan', label: 'Electric Cyan', swatch: 'bg-cyan-400' },
  { id: 'electric', label: 'Deep Electric Blue', swatch: 'bg-blue-500' },
  { id: 'teal', label: 'Cyber Teal', swatch: 'bg-teal-400' },
]

const THEME_OPTIONS = [
  { id: 'dark', label: 'Deep Navy (Default)' },
  { id: 'midnight', label: 'Midnight Contrast' },
  { id: 'slate', label: 'Blue Slate' },
]

function ToggleRow({ id, label, description, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/55 px-4 py-3 transition hover:border-slate-700"
    >
      <div>
        <p className="text-xs font-semibold text-slate-100">{label}</p>
        {description && <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 cursor-pointer rounded"
      />
    </label>
  )
}

export function SettingsPage() {
  const { preferences, updateSection, resetPreferences } = usePreferences()
  const [savedToast, setSavedToast] = useState(false)

  const flashSaved = () => {
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 2600)
  }

  return (
    <div className="space-y-6 density-gap">
      <PageHeader
        title="Settings"
        subtitle="Customize profile details, appearance tokens, notification rules, and dashboard preferences. Saved locally in your browser."
        badgeText="Local Storage Only"
        actions={
          <div className="flex items-center gap-2">
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Saved locally
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                resetPreferences()
                flashSaved()
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-rose-400/50 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Profile Settings */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <User className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-100">Profile Settings</h3>
          </div>
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs font-medium text-slate-300">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={preferences.profile.name}
                  onChange={(e) => {
                    updateSection('profile', { name: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-role" className="mb-1 block text-xs font-medium text-slate-300">
                  Role / Title
                </label>
                <input
                  id="prof-role"
                  type="text"
                  value={preferences.profile.role}
                  onChange={(e) => {
                    updateSection('profile', { role: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="prof-email" className="mb-1 block text-xs font-medium text-slate-300">
                Email (Demo Placeholder)
              </label>
              <input
                id="prof-email"
                type="email"
                value={preferences.profile.email}
                onChange={(e) => {
                  updateSection('profile', { email: e.target.value })
                  flashSaved()
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-vid" className="mb-1 block text-xs font-medium text-slate-300">
                  Demo Vehicle Profile ID
                </label>
                <input
                  id="prof-vid"
                  type="text"
                  value={preferences.profile.vehicleId}
                  onChange={(e) => {
                    updateSection('profile', { vehicleId: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-cyan-200 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-chem" className="mb-1 block text-xs font-medium text-slate-300">
                  Battery Pack Spec
                </label>
                <input
                  id="prof-chem"
                  type="text"
                  value={preferences.profile.packChemistry}
                  onChange={(e) => {
                    updateSection('profile', { packChemistry: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Appearance Settings */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-100">Appearance Settings</h3>
          </div>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Surface Theme Tone</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {THEME_OPTIONS.map((t) => {
                  const active = preferences.appearance.theme === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        updateSection('appearance', { theme: t.id })
                        flashSaved()
                      }}
                      className={cn(
                        'rounded-xl border px-3 py-2.5 text-xs font-medium transition',
                        active
                          ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      )}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Accent Highlight</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {ACCENT_OPTIONS.map((a) => {
                  const active = preferences.appearance.accent === a.id
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        updateSection('appearance', { accent: a.id })
                        flashSaved()
                      }}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition',
                        active
                          ? 'border-cyan-400/70 bg-cyan-500/15 text-slate-50'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      )}
                    >
                      <span className={cn('h-3 w-3 rounded-full', a.swatch)} />
                      <span className="truncate">{a.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <ToggleRow
                id="toggle-anim"
                label="UI & 3D Animations"
                description="Energy flow, floats & transitions"
                checked={preferences.appearance.animations}
                onChange={(v) => {
                  updateSection('appearance', { animations: v })
                  flashSaved()
                }}
              />
              <ToggleRow
                id="toggle-banner"
                label="Show Demo Banner"
                description="Top demonstration mode notice"
                checked={preferences.appearance.showDemoBanner}
                onChange={(v) => {
                  updateSection('appearance', { showDemoBanner: v })
                  flashSaved()
                }}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Layout Density</p>
              <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/70 p-1">
                {['comfortable', 'compact'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      updateSection('appearance', { density: d })
                      flashSaved()
                    }}
                    className={cn(
                      'rounded-lg px-4 py-1.5 text-xs font-medium capitalize transition',
                      preferences.appearance.density === d
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-200'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Notification Preferences */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <Bell className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-100">Notification Preferences</h3>
          </div>
          <div className="space-y-2.5">
            <ToggleRow
              id="ntf-soc"
              label="Low SOC Threshold Alerts"
              description="Notify when sample charge drops below 20%"
              checked={preferences.notifications.socAlerts}
              onChange={(v) => {
                updateSection('notifications', { socAlerts: v })
                flashSaved()
              }}
            />
            <ToggleRow
              id="ntf-thermal"
              label="Thermal Warning Alerts"
              description="Flag cells rising above recommended temperature band"
              checked={preferences.notifications.thermalWarnings}
              onChange={(v) => {
                updateSection('notifications', { thermalWarnings: v })
                flashSaved()
              }}
            />
            <ToggleRow
              id="ntf-cyber"
              label="Cybersecurity Anomaly Notifications"
              description="Alert on sample suspicious CAN or network patterns"
              checked={preferences.notifications.cyberAnomalies}
              onChange={(v) => {
                updateSection('notifications', { cyberAnomalies: v })
                flashSaved()
              }}
            />
            <ToggleRow
              id="ntf-charge"
              label="Charging Session Updates"
              description="Notify when target SOC simulation is reached"
              checked={preferences.notifications.chargingComplete}
              onChange={(v) => {
                updateSection('notifications', { chargingComplete: v })
                flashSaved()
              }}
            />
            <ToggleRow
              id="ntf-digest"
              label="Weekly Analytics Digest (Future)"
              description="Reserved preference for backend email reports"
              checked={preferences.notifications.weeklyReportDigest}
              onChange={(v) => {
                updateSection('notifications', { weeklyReportDigest: v })
                flashSaved()
              }}
            />
          </div>
        </GlassCard>

        {/* Dashboard Preferences */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-100">Dashboard Preferences</h3>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pref-temp-unit" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Temperature Unit
                </label>
                <select
                  id="pref-temp-unit"
                  value={preferences.dashboard.tempUnit}
                  onChange={(e) => {
                    updateSection('dashboard', { tempUnit: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="C">Celsius (°C)</option>
                  <option value="F">Fahrenheit (°F)</option>
                </select>
              </div>
              <div>
                <label htmlFor="pref-range" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Default Monitoring Range
                </label>
                <select
                  id="pref-range"
                  value={preferences.dashboard.defaultTimeRange}
                  onChange={(e) => {
                    updateSection('dashboard', { defaultTimeRange: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="1h">Last hour</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pref-rate" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Electricity Rate (per kWh)
                </label>
                <input
                  id="pref-rate"
                  type="number"
                  min="0.01"
                  max="2"
                  step="0.01"
                  value={preferences.dashboard.electricityRate}
                  onChange={(e) => {
                    updateSection('dashboard', { electricityRate: Number(e.target.value) || 0.16 })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pref-currency" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Currency Symbol
                </label>
                <select
                  id="pref-currency"
                  value={preferences.dashboard.currencySymbol}
                  onChange={(e) => {
                    updateSection('dashboard', { currencySymbol: e.target.value })
                    flashSaved()
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="$">USD ($)</option>
                  <option value="₹">INR (₹)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                </select>
              </div>
            </div>
            <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-[11px] text-slate-400">
              Note: Changing temperature unit or electricity rate updates charts and Smart Charging estimates across the dashboard immediately.
            </p>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
