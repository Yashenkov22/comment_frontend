import type { VisionFolder, VisionProfile } from '@/types'

/** GET /api/utils/folders и GET /api/utils/folder_profiles. */

export interface ApiVisionFolder {
  folder_id: string
  folder_name: string
  folder_icon?: string | null
  folder_color?: string | null
}

export interface ApiVisionProfile {
  profile_id: string
  folder_id: string
  profile_name: string
  /** Vision отдаёт то строкой, то массивом — приводим к строке. */
  profile_status?: string | unknown[] | null
  running?: boolean | null
  is_taken: boolean
  taken_by_username?: string | null
}

function toStatus(value: ApiVisionProfile['profile_status']): string | null {
  if (typeof value === 'string') return value || null
  if (Array.isArray(value)) return value.filter(Boolean).join(', ') || null
  return null
}

export const toFolder = (f: ApiVisionFolder): VisionFolder => ({
  id: f.folder_id,
  name: f.folder_name,
  icon: f.folder_icon ?? null,
  color: f.folder_color ?? null,
})

export const toProfile = (p: ApiVisionProfile): VisionProfile => ({
  id: p.profile_id,
  folderId: p.folder_id,
  name: p.profile_name,
  status: toStatus(p.profile_status),
  running: p.running ?? null,
  isTaken: p.is_taken,
  takenBy: p.taken_by_username ?? null,
})
