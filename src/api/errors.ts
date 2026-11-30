/** Ошибка от API: код состояния плюс сообщение для пользователя. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }

  /** Токен недействителен — нужно разлогинить. */
  get isUnauthorized(): boolean {
    return this.status === 401
  }
}

/** Текст ошибки для показа в интерфейсе. */
export function errorText(e: unknown): string {
  if (e instanceof ApiError) return e.message
  if (e instanceof Error) return e.message || 'Непредвиденная ошибка'
  return 'Непредвиденная ошибка'
}
