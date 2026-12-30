/**
 * EV Intelligence Public API Client
 *
 * Connects directly to the FastAPI backend for dashboard data and analytics.
 * No login, registration, or access token headers are attached.
 */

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
 * Plain fetch helper against the configured backend base URL.
 * Never reads or sends access tokens, passwords, or Authorization headers.
 */
export async function apiFetch(path, options = {}) {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    throw new Error('VITE_API_BASE_URL is not configured.')
  }
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...(options.headers || {}) },
  })
}
