import { createContext, useContext, useCallback, useEffect, useState } from 'react'
import {
  authenticateUser,
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  logoutAccount,
  registerAccount,
} from '../utils/authService'

/**
 * REAL FASTAPI + POSTGRESQL AUTHENTICATION CONTEXT
 * Hydrates session on load via GET /api/auth/me using the stored Bearer JWT.
 * Never grants access without backend verification.
 */

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()))
  const [authNotice, setAuthNotice] = useState('')

  useEffect(() => {
    let active = true

    async function hydrateSession() {
      const token = getStoredToken()
      if (!token) {
        if (active) setInitializing(false)
        return
      }

      const result = await fetchCurrentUser()
      if (!active) return

      if (result.ok && result.user) {
        setUser(result.user)
        setAuthNotice('')
      } else {
        setUser(null)
        if (result.expired || result.unavailable) {
          setAuthNotice(result.error || 'Session could not be verified. Please sign in again.')
        }
      }
      setInitializing(false)
    }

    hydrateSession()
    return () => {
      active = false
    }
  }, [])

  const clearAuthNotice = useCallback(() => {
    setAuthNotice('')
  }, [])

  const register = useCallback(async (payload) => {
    return registerAccount(payload)
  }, [])

  const login = useCallback(async ({ email, password, remember }) => {
    setAuthNotice('')
    const result = await authenticateUser({ email, password, remember })
    if (result.ok && result.user) {
      setUser(result.user)
    }
    return result
  }, [])

  const refreshUser = useCallback(async () => {
    const result = await fetchCurrentUser()
    if (result.ok && result.user) {
      setUser(result.user)
    } else if (result.expired) {
      clearStoredToken()
      setUser(null)
      setAuthNotice(result.error || 'Your session has expired. Please sign in again.')
    }
    return result
  }, [])

  const logout = useCallback(async () => {
    const res = await logoutAccount()
    setUser(null)
    setAuthNotice('')
    return res
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        initializing,
        authNotice,
        clearAuthNotice,
        register,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
