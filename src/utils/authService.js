/**
 * EV Intelligence Authentication API Client
 *
 * Connects directly to the FastAPI + PostgreSQL authentication backend:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   GET  /api/auth/me
 *   POST /api/auth/logout
 *
 * Security notes:
 * - Passwords are sent ONLY inside HTTPS/local JSON request bodies and are NEVER stored
 *   in localStorage, sessionStorage, or React state beyond active form submission.
 * - Only the signed JWT access token is stored (localStorage when "Remember Me" is checked,
 *   sessionStorage otherwise).
 */

const TOKEN_STORAGE_KEY = 'ev_intelligence_access_token'
const LEGACY_KEYS = [
  'ev_intelligence_users_v1',
  'ev_intelligence_session_local_v1',
  'ev_intelligence_session_temp_v1',
  'ev_intelligence_demo_session_local',
  'ev_intelligence_demo_session_temp',
]

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL
  if (configured && String(configured).trim()) {
    return String(configured).trim().replace(/\/+$/, '')
  }
  if (import.meta.env.DEV) {
    return 'http://127.0.0.1:8000'
  }
  return ''
}

/**
 * Authenticated fetch helper attaching the stored Bearer JWT token.
 * Never sends credentials in query strings or stores passwords.
 */
export async function authFetch(path, options = {}) {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    throw new Error('VITE_API_BASE_URL is not configured.')
  }
  const token = getStoredToken()
  const headers = { ...(options.headers || {}) }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  })
}

function cleanupLegacyStorage() {
  try {
    LEGACY_KEYS.forEach((key) => {
      localStorage.removeItem(key)
      sessionStorage.removeItem(key)
    })
  } catch {
    // Ignore restricted storage errors
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function storeAccessToken(token, remember) {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    if (remember) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    }
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    cleanupLegacyStorage()
  } catch {
    // Ignore storage errors
  }
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? '').trim())
}

export function evaluatePasswordStrength(password) {
  const pwd = String(password ?? '')
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-700', hint: '' }

  let score = 0
  if (pwd.length >= 8) score += 1
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1
  if (/\d/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1

  if (pwd.length < 8) {
    return { score: 1, label: 'Weak', color: 'bg-rose-500', hint: 'Use at least 8 characters.' }
  }
  if (score <= 1) {
    return { score: 1, label: 'Weak', color: 'bg-rose-500', hint: 'Add uppercase letters, numbers, or symbols.' }
  }
  if (score === 2) {
    return { score: 2, label: 'Fair', color: 'bg-amber-400', hint: 'Add numbers or symbols to strengthen.' }
  }
  if (score === 3) {
    return { score: 3, label: 'Good', color: 'bg-cyan-400', hint: 'Strong password — add a symbol for max strength.' }
  }
  return { score: 4, label: 'Strong', color: 'bg-emerald-400', hint: 'Excellent password strength.' }
}

function normalizeUser(apiUser) {
  if (!apiUser) return null
  return {
    id: apiUser.id,
    fullName: apiUser.full_name ?? apiUser.fullName ?? '',
    full_name: apiUser.full_name ?? apiUser.fullName ?? '',
    email: apiUser.email,
    role: 'EV Platform User',
    createdAt: apiUser.created_at ?? null,
    updatedAt: apiUser.updated_at ?? null,
  }
}

function mapValidationField(loc) {
  const key = Array.isArray(loc) ? String(loc[loc.length - 1] ?? '') : ''
  if (key === 'full_name' || key === 'fullName') return 'fullName'
  if (key === 'email') return 'email'
  if (key === 'password') return 'password'
  return 'form'
}

function extractApiError(payload, fallbackMessage) {
  if (!payload) return { field: 'form', error: fallbackMessage }
  const detail = payload.detail

  if (typeof detail === 'string' && detail.trim()) {
    return { field: 'form', error: detail }
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    const field = mapValidationField(first?.loc)
    let message = String(first?.msg ?? fallbackMessage)
    // Clean verbose Pydantic prefix if present
    message = message.replace(/^Value error,\s*/i, '')
    if (field === 'email' && /not a valid email/i.test(message)) {
      if (/reserved|special-use/i.test(message)) {
        message = 'Please use a standard email domain (reserved domains like .local are not accepted).'
      } else {
        message = 'Please enter a valid email address.'
      }
    }
    return { field, error: message }
  }

  return { field: 'form', error: fallbackMessage }
}

async function apiRequest(path, { method = 'GET', body, token, timeoutMs = 10000 } = {}) {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    return {
      ok: false,
      status: 0,
      unavailable: true,
      error: 'API base URL is not configured. Set VITE_API_BASE_URL in your environment.',
    }
  }

  const controller = new AbortController()
  const timerId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const headers = {}
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })

    let data = null
    try {
      data = await response.json()
    } catch {
      data = null
    }

    if (!response.ok) {
      const parsed = extractApiError(data, `Request failed (${response.status}).`)
      return {
        ok: false,
        status: response.status,
        unavailable: response.status === 503 || response.status === 502 || response.status === 504,
        field: parsed.field,
        error: parsed.error,
        data,
      }
    }

    return { ok: true, status: response.status, data }
  } catch (err) {
    const isTimeout = err?.name === 'AbortError'
    return {
      ok: false,
      status: 0,
      unavailable: true,
      field: 'form',
      error: isTimeout
        ? 'The authentication server timed out. Please try again.'
        : 'Backend server is unavailable. Please ensure the FastAPI server is running.',
    }
  } finally {
    clearTimeout(timerId)
  }
}

export async function registerAccount({ fullName, email, password, confirmPassword }) {
  const cleanName = String(fullName ?? '').trim()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const rawPassword = String(password ?? '')
  const rawConfirm = String(confirmPassword ?? '')

  if (!cleanName) {
    return { ok: false, field: 'fullName', error: 'Full name is required.' }
  }
  if (cleanName.length < 2) {
    return { ok: false, field: 'fullName', error: 'Please enter at least 2 characters.' }
  }
  if (!cleanEmail) {
    return { ok: false, field: 'email', error: 'Email address is required.' }
  }
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, field: 'email', error: 'Please enter a valid email address.' }
  }
  if (!rawPassword) {
    return { ok: false, field: 'password', error: 'Password is required.' }
  }
  if (rawPassword.length < 8) {
    return { ok: false, field: 'password', error: 'Password must be at least 8 characters long.' }
  }
  if (!rawConfirm) {
    return { ok: false, field: 'confirmPassword', error: 'Please confirm your password.' }
  }
  if (rawPassword !== rawConfirm) {
    return { ok: false, field: 'confirmPassword', error: 'Passwords do not match.' }
  }

  const result = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: {
      full_name: cleanName,
      email: cleanEmail,
      password: rawPassword,
    },
  })

  if (!result.ok) {
    if (result.status === 409) {
      return {
        ok: false,
        field: 'email',
        error: result.error || 'An account with this email address already exists.',
      }
    }
    if (result.unavailable) {
      return {
        ok: false,
        field: 'form',
        unavailable: true,
        error: result.error || 'Backend server is unavailable. Please try again later.',
      }
    }
    return { ok: false, field: result.field || 'form', error: result.error }
  }

  return {
    ok: true,
    message: result.data?.message || 'Account created successfully.',
    user: normalizeUser(result.data?.user),
  }
}

export async function authenticateUser({ email, password, remember }) {
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const rawPassword = String(password ?? '')

  if (!cleanEmail) {
    return { ok: false, field: 'email', error: 'Email address is required.' }
  }
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, field: 'email', error: 'Please enter a valid email address.' }
  }
  if (!rawPassword) {
    return { ok: false, field: 'password', error: 'Password is required.' }
  }

  const result = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: {
      email: cleanEmail,
      password: rawPassword,
    },
  })

  if (!result.ok) {
    if (result.status === 401) {
      return { ok: false, field: 'form', error: result.error || 'Incorrect email or password.' }
    }
    if (result.unavailable) {
      return {
        ok: false,
        field: 'form',
        unavailable: true,
        error: result.error || 'Backend server is unavailable. Please try again later.',
      }
    }
    return { ok: false, field: result.field || 'form', error: result.error }
  }

  const token = result.data?.access_token
  const apiUser = result.data?.user
  if (!token || !apiUser) {
    return { ok: false, field: 'form', error: 'Unexpected response from authentication server.' }
  }

  cleanupLegacyStorage()
  storeAccessToken(token, Boolean(remember))

  return {
    ok: true,
    token,
    expiresIn: result.data?.expires_in ?? null,
    user: normalizeUser(apiUser),
  }
}

export async function fetchCurrentUser() {
  const token = getStoredToken()
  if (!token) {
    return { ok: false, missingToken: true, user: null }
  }

  const result = await apiRequest('/api/auth/me', {
    method: 'GET',
    token,
  })

  if (!result.ok) {
    if (result.status === 401 || result.status === 403) {
      clearStoredToken()
      return {
        ok: false,
        expired: true,
        user: null,
        error: result.error || 'Your session has expired or is invalid. Please sign in again.',
      }
    }
    return {
      ok: false,
      unavailable: true,
      user: null,
      error: result.error || 'Unable to verify session because the backend server is unavailable.',
    }
  }

  return { ok: true, user: normalizeUser(result.data) }
}

export async function logoutAccount() {
  const token = getStoredToken()
  let revokedOnServer = false

  if (token) {
    const result = await apiRequest('/api/auth/logout', {
      method: 'POST',
      token,
      timeoutMs: 6000,
    })
    revokedOnServer = result.ok
  }

  clearStoredToken()
  return { ok: true, revokedOnServer }
}
