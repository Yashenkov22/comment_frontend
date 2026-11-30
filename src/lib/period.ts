import type { PeriodDays } from '@/types'

/** Код периода, как его понимает бэкенд. */
export type ApiPeriodCode = 'today' | '7d' | '30d' | 'custom'

const CODES: Record<PeriodDays, ApiPeriodCode> = {
  1: 'today',
  7: '7d',
  30: '30d',
}

export const periodCode = (period: PeriodDays): ApiPeriodCode => CODES[period]

/**
 * Часовой пояс оператора в формате IANA: Europe/Moscow, Asia/Bangkok.
 * Границы суток считает сервер, фронт только сообщает, чьи это сутки —
 * поэтому вопрос «aware или naive datetime» фронта больше не касается.
 */
export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}
