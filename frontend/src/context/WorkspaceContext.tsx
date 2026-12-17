import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Department, Status, Urgency } from '../types/petition'

/**
 * Per-browser workspace conveniences: bookmarks, recently viewed petitions, saved filter
 * views and read notifications. These are UI preferences, not petition data.
 */
export interface SavedView { id: string; name: string; query: string }
interface Workspace {
  bookmarks: string[]
  recent: string[]
  savedViews: SavedView[]
  readNotifications: string[]
  toggleBookmark: (ref: string) => void
  isBookmarked: (ref: string) => boolean
  markViewed: (ref: string) => void
  saveView: (name: string, query: string) => void
  deleteView: (id: string) => void
  markRead: (ids: string[]) => void
}
export type ViewFilter = { department?: Department; urgency?: Urgency; status?: Status }

const KEY = 'civicpulse.workspace.v1'
const C = createContext<Workspace | null>(null)

function load() {
  try {
    return { bookmarks: [], recent: [], savedViews: [], readNotifications: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { bookmarks: [], recent: [], savedViews: [], readNotifications: [] }
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ bookmarks: string[]; recent: string[]; savedViews: SavedView[]; readNotifications: string[] }>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])
  const toggleBookmark = useCallback((ref: string) => setState((s) => ({ ...s, bookmarks: s.bookmarks.includes(ref) ? s.bookmarks.filter((b) => b !== ref) : [ref, ...s.bookmarks] })), [])
  const markViewed = useCallback((ref: string) => setState((s) => (s.recent[0] === ref ? s : { ...s, recent: [ref, ...s.recent.filter((r) => r !== ref)].slice(0, 8) })), [])
  const saveView = useCallback((name: string, query: string) => setState((s) => ({ ...s, savedViews: [...s.savedViews, { id: `v${Date.now()}`, name, query }] })), [])
  const deleteView = useCallback((id: string) => setState((s) => ({ ...s, savedViews: s.savedViews.filter((v) => v.id !== id) })), [])
  const markRead = useCallback((ids: string[]) => setState((s) => ({ ...s, readNotifications: [...new Set([...s.readNotifications, ...ids])].slice(-500) })), [])
  return (
    <C.Provider value={{ ...state, toggleBookmark, isBookmarked: (r) => state.bookmarks.includes(r), markViewed, saveView, deleteView, markRead }}>{children}</C.Provider>
  )
}

export function useWorkspace() {
  const c = useContext(C)
  if (!c) throw new Error('useWorkspace outside WorkspaceProvider')
  return c
}
