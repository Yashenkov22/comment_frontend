import type { User } from '@/types'

/** Ответ POST /api/auth/login и POST /api/auth/refresh. */
export interface ApiTokens {
  access_token: string
  refresh_token?: string
}

/** Ответ GET /api/auth/me. */
export interface ApiMe {
  id: number
  username: string
  is_superadmin: boolean
  scopes: string[]
  /** Что показывать в панели — источник правды для меню. */
  features: string[]
}

export function toUser(me: ApiMe): User {
  return {
    id: String(me.id),
    login: me.username,
    name: me.username,
    role: me.is_superadmin ? 'admin' : 'operator',
    scopes: me.scopes ?? [],
    features: me.features ?? [],
  }
}
