import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { PreferencesProvider } from './hooks/usePreferences'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { DashboardLayout } from './layouts/DashboardLayout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { OverviewPage } from './pages/OverviewPage'
import { BatteryMonitoringPage } from './pages/BatteryMonitoringPage'
import { AIPredictionsPage } from './pages/AIPredictionsPage'
import { SmartChargingPage } from './pages/SmartChargingPage'
import { CybersecurityPage } from './pages/CybersecurityPage'
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage'
import { DatasetInformationPage } from './pages/DatasetInformationPage'
import { SettingsPage } from './pages/SettingsPage'

function SessionLoadingScreen() {
  return (
    <div className="ev-grid-bg flex min-h-[100svh] w-full flex-col items-center justify-center bg-[#050b18] px-4 text-slate-200">
      <div className="glass-panel flex items-center gap-3 rounded-2xl px-6 py-4">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        <div className="text-left">
          <p className="font-display text-sm font-semibold text-slate-100">EV Intelligence</p>
          <p className="text-xs text-slate-400">Verifying your session with backend...</p>
        </div>
      </div>
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth()
  const location = useLocation()
  if (initializing) {
    return <SessionLoadingScreen />
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return children
}

function PublicAuthRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth()
  if (initializing) {
    return <SessionLoadingScreen />
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }
  return children
}

export function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicAuthRoute>
                  <LoginPage />
                </PublicAuthRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicAuthRoute>
                  <RegisterPage />
                </PublicAuthRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="battery-monitoring" element={<BatteryMonitoringPage />} />
              <Route path="ai-predictions" element={<AIPredictionsPage />} />
              <Route path="smart-charging" element={<SmartChargingPage />} />
              <Route path="cybersecurity" element={<CybersecurityPage />} />
              <Route path="analytics" element={<AnalyticsReportsPage />} />
              <Route path="datasets" element={<DatasetInformationPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  )
}

export default App
