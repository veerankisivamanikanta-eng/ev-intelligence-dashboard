import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PreferencesProvider } from './hooks/usePreferences'
import { DashboardLayout } from './layouts/DashboardLayout'
import { OverviewPage } from './pages/OverviewPage'
import { BatteryMonitoringPage } from './pages/BatteryMonitoringPage'
import { AIPredictionsPage } from './pages/AIPredictionsPage'
import { SmartChargingPage } from './pages/SmartChargingPage'
import { CybersecurityPage } from './pages/CybersecurityPage'
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage'
import { DatasetInformationPage } from './pages/DatasetInformationPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  return (
    <PreferencesProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="battery-monitoring" element={<BatteryMonitoringPage />} />
            <Route path="ai-predictions" element={<AIPredictionsPage />} />
            <Route path="smart-charging" element={<SmartChargingPage />} />
            <Route path="cybersecurity" element={<CybersecurityPage />} />
            <Route path="analytics" element={<AnalyticsReportsPage />} />
            <Route path="datasets" element={<DatasetInformationPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PreferencesProvider>
  )
}

export default App
