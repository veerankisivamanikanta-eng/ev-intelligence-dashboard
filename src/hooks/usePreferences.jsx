import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'ev_intelligence_preferences_v1'

export const DEFAULT_PREFERENCES = {
  profile: {
    name: 'Aarav Mehta',
    role: 'EV Systems Lead',
    email: 'demo.engineer@ev-intelligence.local',
    vehicleId: 'EV-DEMO-78KWH-01',
    packChemistry: 'NMC 811 • 400V Architecture',
  },
  appearance: {
    theme: 'dark', // 'dark' | 'midnight' | 'slate'
    accent: 'cyan', // 'cyan' | 'electric' | 'teal'
    density: 'comfortable', // 'comfortable' | 'compact'
    animations: true,
    showDemoBanner: true,
  },
  notifications: {
    socAlerts: true,
    thermalWarnings: true,
    cyberAnomalies: true,
    chargingComplete: true,
    weeklyReportDigest: false,
    soundAlerts: false,
  },
  dashboard: {
    tempUnit: 'C', // 'C' | 'F'
    defaultTimeRange: '24h', // '1h' | '24h' | '7d' | '30d'
    autoRefreshPreview: false,
    currencySymbol: '$',
    electricityRate: 0.16,
  },
}

const PreferencesContext = createContext(null)

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) return DEFAULT_PREFERENCES
      const parsed = JSON.parse(saved)
      return {
        profile: { ...DEFAULT_PREFERENCES.profile, ...parsed.profile },
        appearance: { ...DEFAULT_PREFERENCES.appearance, ...parsed.appearance },
        notifications: { ...DEFAULT_PREFERENCES.notifications, ...parsed.notifications },
        dashboard: { ...DEFAULT_PREFERENCES.dashboard, ...parsed.dashboard },
      }
    } catch {
      return DEFAULT_PREFERENCES
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
    } catch {
      // Ignore storage quota / privacy errors
    }

    const root = document.documentElement
    root.dataset.theme = preferences.appearance.theme
    root.dataset.accent = preferences.appearance.accent
    root.dataset.density = preferences.appearance.density
    root.dataset.animations = preferences.appearance.animations ? 'on' : 'off'
  }, [preferences])

  const updateSection = (section, patch) => {
    setPreferences((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...patch },
    }))
  }

  const resetPreferences = () => {
    setPreferences(DEFAULT_PREFERENCES)
  }

  return (
    <PreferencesContext.Provider value={{ preferences, updateSection, resetPreferences }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider')
  return ctx
}
