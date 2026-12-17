import axios, { AxiosError } from 'axios'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '')

/** Mock mode is ON unless VITE_USE_MOCK is explicitly "false". */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000, // first ML inference on the backend can be slow
  headers: { 'Content-Type': 'application/json' },
})

/** Turns any error into a message fit for the UI. */
export function getErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.'
    if (!err.response) return `Cannot reach the backend at ${API_BASE_URL}. Check that it is running and reachable from this computer.`
    const detail = (err.response.data as { detail?: unknown })?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg) // FastAPI validation error
    return `Request failed (${err.response.status}).`
  }
  if (err instanceof Error) return err.message
  return 'Something went wrong.'
}
