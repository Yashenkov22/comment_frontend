import { createContext } from 'react'
import type { Credentials, User } from '@/types'

export type AuthStatus = 'checking' | 'authorized' | 'anonymous'

export interface AuthValue {
  status: AuthStatus
  user: User | null
  login: (credentials: Credentials) => Promise<void>
  logout: () => Promise<void>
}

/** Контекст сессии отдельно от провайдера: так работает HMR. */
export const AuthContext = createContext<AuthValue | null>(null)
