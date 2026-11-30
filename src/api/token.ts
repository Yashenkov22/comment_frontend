const ACCESS_KEY = 'ab_admin_token'
const REFRESH_KEY = 'ab_admin_refresh'

let access: string | null = null
let refresh: string | null = null

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    /* приватный режим — переживём, токены останутся в памяти */
  }
}

/**
 * Пара токенов сессии. Держим в памяти, дублируем в localStorage,
 * чтобы перезагрузка страницы не выбрасывала на вход.
 */
export const tokenStore = {
  get(): string | null {
    if (access === null) access = read(ACCESS_KEY)
    return access
  },

  getRefresh(): string | null {
    if (refresh === null) refresh = read(REFRESH_KEY)
    return refresh
  },

  /** refresh необязателен: при продлении бэк может вернуть только access. */
  set(accessToken: string, refreshToken?: string | null): void {
    access = accessToken
    write(ACCESS_KEY, accessToken)
    if (refreshToken) {
      refresh = refreshToken
      write(REFRESH_KEY, refreshToken)
    }
  },

  clear(): void {
    access = null
    refresh = null
    write(ACCESS_KEY, null)
    write(REFRESH_KEY, null)
  },
}
