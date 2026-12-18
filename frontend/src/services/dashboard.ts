import { http } from './config'
import type { Department } from '../types/petition'

export interface RepeatGroup {
  locality: string
  department: Department | null
  summary: string
  references: string[]
  report_count: number
  open_count: number
  latest_at: string
  reported_after_resolution: boolean
}

export async function loadRepeatGroups(query: string, signal: AbortSignal) {
  const { data } = await http.get<{ repeat_groups: RepeatGroup[] }>(`/api/dashboard/stats?${query}`, { signal })
  return data.repeat_groups
}
