import { ApiError } from './errors'
import { tokenStore } from './token'

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  /** Не подставлять Authorization — для логина и продления токена. */
  anonymous?: boolean
  /** Не пытаться продлить токен при 401 — чтобы не зациклить refresh. */
  noRefresh?: boolean
}

/**
 * Обёртка над fetch: база из env, токен в заголовке, разбор ошибок FastAPI,
 * одна попытка продлить просроченный токен. Единственное место, где фронт
 * знает про транспорт.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await send(path, options)

  // Токен просрочен: продлеваем один раз и повторяем исходный запрос.
  if (res.status === 401 && !options.anonymous && !options.noRefresh) {
    const renewed = await refreshOnce()
    if (renewed) return parse<T>(await send(path, options))
  }

  return parse<T>(res)
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  // noRefresh разбирается в request(), в сам fetch не уходит
  const { body, anonymous, noRefresh, headers, ...rest } = options
  void noRefresh

  const h = new Headers(headers)
  if (body !== undefined) h.set('Content-Type', 'application/json')
  if (!anonymous) {
    const token = tokenStore.get()
    if (token) h.set('Authorization', `Bearer ${token}`)
  }

  try {
    return await fetch(`${BASE}${path}`, {
      ...rest,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Сервер недоступен. Проверьте, что бэкенд запущен.')
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T

  const text = await res.text()
  const data: unknown = text ? safeJson(text) : null

  if (!res.ok) throw new ApiError(res.status, errorMessage(data, res.status))

  return data as T
}

/** FastAPI кладёт текст в detail: строкой или списком ошибок валидации. */
function errorMessage(data: unknown, status: number): string {
  const payload = data as
    | { detail?: unknown; message?: string; error?: string }
    | null

  const detail = payload?.detail
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: string } | undefined
    if (first?.msg) return first.msg
  }

  if (payload?.message) return payload.message
  if (payload?.error) return payload.error

  // 5xx без разбираемого тела — это обычно упавший или не поднятый бэкенд:
  // vite-прокси в таком случае отвечает 500 с текстом, а не с JSON.
  if (status >= 500) return `Бэкенд недоступен или вернул ошибку (${status})`

  return `Ошибка ${status}`
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/* ---------------------- продление токена ---------------------- */

let inFlight: Promise<boolean> | null = null

/** Параллельные запросы, получившие 401, ждут одного общего обновления. */
function refreshOnce(): Promise<boolean> {
  if (!inFlight) {
    inFlight = doRefresh().finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = tokenStore.getRefresh()
  if (!refreshToken) return false

  try {
    const tokens = await request<{ access_token: string; refresh_token?: string }>(
      '/auth/refresh',
      {
        method: 'POST',
        body: { refresh_token: refreshToken },
        anonymous: true,
        noRefresh: true,
      },
    )
    if (!tokens?.access_token) return false
    tokenStore.set(tokens.access_token, tokens.refresh_token ?? null)
    return true
  } catch {
    // Refresh тоже протух — пусть исходный запрос вернёт 401 и нас разлогинят.
    tokenStore.clear()
    return false
  }
}
