import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api, errorText } from '@/api'
import { NO_GROUP } from '@/api/dto/overview'
import type { Account, GroupOption } from '@/types'
import { AppMetaContext } from './appMetaContext'
import type { AppMetaValue, Counters } from './appMetaContext'

const EMPTY: Counters = { accounts: 0, groups: 0, alerts: 0 }

/**
 * Справочники, нужные всему приложению: группы, аккаунты, счётчики в сайдбаре.
 * Грузятся один раз после входа, а не на каждом экране.
 */
export function AppMetaProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<GroupOption[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  const reload = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)

    // Группы берём из меню обзора: это единственный источник, где их id
    // те же, что в group_id аккаунтов.
    Promise.all([api.stats.groupMenu({ includeArchived: false }), api.accounts.list()])
      .then(([menu, list]) => {
        if (!alive) return
        setGroups(menu.groups)
        setAccounts(list)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setError(errorText(e))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [tick])

  const counters = useMemo<Counters>(() => {
    if (!accounts.length) return EMPTY
    const active = accounts.filter((a) => a.archivedAt === null)
    return {
      accounts: active.length,
      // «Без группы» — служебная строка меню, а не группа: в счётчик не идёт.
      groups: groups.filter((g) => g.id !== NO_GROUP).length,
      alerts: active.filter((a) => a.status !== 'ok').length,
    }
  }, [accounts, groups])

  const value = useMemo<AppMetaValue>(
    () => ({ groups, accounts, counters, loading, error, reload }),
    [groups, accounts, counters, loading, error, reload],
  )

  return <AppMetaContext.Provider value={value}>{children}</AppMetaContext.Provider>
}
