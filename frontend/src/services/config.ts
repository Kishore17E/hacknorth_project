import axios, { AxiosError } from 'axios'
import type { DataSource } from '../types/petition'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')

/** "mock" unless VITE_DATA_MODE is explicitly "api". */
export const DATA_MODE: DataSource = import.meta.env.VITE_DATA_MODE === 'api' ? 'api' : 'mock'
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
