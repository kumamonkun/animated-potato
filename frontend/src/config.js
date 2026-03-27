const DEFAULT_DEV_API_BASE_URL = 'http://localhost:8000'

const configuredApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? DEFAULT_DEV_API_BASE_URL : '')
).trim()

export const API_BASE_URL = configuredApiBaseUrl.replace(/\/+$/, '')

export function apiUrl(path = '') {
  const normalizedPath = path ? (path.startsWith('/') ? path : `/${path}`) : ''
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath || '/'
}
