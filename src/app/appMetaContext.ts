import { createContext } from 'react'
import type { Account, GroupOption } from '@/types'

export interface Counters {
  /** Активных аккаунтов. */
  accounts: number
  groups: number
  /** Аккаунтов с проблемой подключения. */
  alerts: number
}

export interface AppMetaValue {
  /** Группы с числом активных аккаунтов — для меток и селектов. */
  groups: GroupOption[]
  /** Все аккаунты, архивные включительно. */
  accounts: Account[]
  counters: Counters
  loading: boolean
  error: string | null
  reload: () => void
}

/** Контекст отдельно от провайдера: так работает HMR. */
export const AppMetaContext = createContext<AppMetaValue | null>(null)
