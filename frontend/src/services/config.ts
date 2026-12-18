import axios, { AxiosError } from 'axios'
import type { DataSource } from '../types/petition'

/**
 * Connection settings: .env provides defaults; Settings → "FastAPI connection" can override
 * them at runtime (stored in this browser). Changing them reloads the app.
 */
const OVERRIDE_KEY = 'civicpulse.connection.v1'
function readOverride(): { mode?: DataSource; url?: string } {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
const standalone = import.meta.env.MODE === 'demo'
const ov = standalone ? {} : readOverride()
export const ENV_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')
export const API_BASE_URL = standalone ? window.location.origin : (ov.url || ENV_API_BASE_URL).replace(/\/$/, '')

/** "mock" unless set to "api" (in .env or in Settings). */
export const DATA_MODE: DataSource = standalone ? 'api' : ov.mode ?? (import.meta.env.VITE_DATA_MODE === 'api' ? 'api' : 'mock')
export const HAS_OVERRIDE = !standalone && !!(ov.mode || ov.url)

export function saveConnection(next: { mode?: DataSource; url?: string } | null) {
  try {
    if (next) localStorage.setItem(OVERRIDE_KEY, JSON.stringify({ ...readOverride(), ...next }))
    else localStorage.removeItem(OVERRIDE_KEY)
  } catch {
    /* ignore */
  }
  window.location.reload()
}

/** Checks a URL without switching to it. */
export async function testConnection(url: string): Promise<{ ok: boolean; detail: string; ms: number }> {
  const start = performance.now()
  const base = url.replace(/\/$/, '')
  for (const path of ['/api/health', '/api/petitions']) {
    try {
      const res = await axios.get(base + path, { timeout: 6000, params: path === '/api/petitions' ? { limit: 1 } : undefined })
      return { ok: true, detail: `${path} answered ${res.status}`, ms: Math.round(performance.now() - start) }
    } catch (e) {
      if (e instanceof AxiosError && e.response && e.response.status !== 404) return { ok: false, detail: `${path} returned ${e.response.status}`, ms: Math.round(performance.now() - start) }
    }
  }
  return { ok: false, detail: `No response from ${base}. Is the server running, reachable and allowing CORS?`, ms: Math.round(performance.now() - start) }
}
export const IS_MOCK = DATA_MODE === 'mock'

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000, // first model inference on the backend can be slow
  headers: { 'Content-Type': 'application/json' },
})

/** Thrown when an optional backend endpoint does not exist yet (404 / 405 / 501). */
export class EndpointUnavailableError extends Error {
  endpoint: string
  constructor(endpoint: string) {
    super(`The backend does not provide ${endpoint} yet.`)
    this.endpoint = endpoint
  }
}

export function isMissingEndpoint(err: unknown) {
  return err instanceof AxiosError && [404, 405, 501].includes(err.response?.status ?? 0)
}

/** Calls an optional endpoint; converts "not implemented" into EndpointUnavailableError. */
export async function optional<T>(endpoint: string, call: () => Promise<T>): Promise<T> {
  try {
    return await call()
  } catch (e) {
    if (isMissingEndpoint(e)) throw new EndpointUnavailableError(endpoint)
    throw e
  }
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof EndpointUnavailableError) return err.message
  if (err instanceof AxiosError) {
    if (err.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.'
    if (!err.response) return `Cannot reach the backend at ${API_BASE_URL}. Check that it is running and reachable from this computer.`
    const detail = (err.response.data as { detail?: unknown } | undefined)?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg)
    if (err.response.status === 404) return 'Not found.'
    return `Request failed (${err.response.status}).`
  }
  if (err instanceof Error) return err.message
  return 'Something went wrong.'
}
