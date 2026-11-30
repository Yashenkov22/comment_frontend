import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api, ApiError, tokenStore } from '@/api'
import type { Credentials, User } from '@/types'
import { AuthContext } from './context'
import type { AuthStatus, AuthValue } from './context'

/**
 * Хранит сессию: токен в tokenStore, пользователь в состоянии.
 * При старте проверяет сохранённый токен через /auth/me.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStore.get() ? 'checking' : 'anonymous',
  )
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    if (!tokenStore.get()) return

    let alive = true
    api.auth
      .me()
      .then((u) => {
        if (!alive) return
        setUser(u)
        setStatus('authorized')
      })
      .catch((e: unknown) => {
        if (!alive) return
        // Токен просрочен или битый — начинаем сессию заново.
        if (e instanceof ApiError && e.isUnauthorized) tokenStore.clear()
        setUser(null)
        setStatus('anonymous')
      })

    return () => {
      alive = false
    }
  }, [])

  const login = useCallback(async (credentials: Credentials) => {
    const session = await api.auth.login(credentials)
    tokenStore.set(session.token)
    setUser(session.user)
    setStatus('authorized')
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.auth.logout()
    } catch {
      // Выход локальный в любом случае: сервер мог уже не знать этот токен.
    }
    tokenStore.clear()
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
