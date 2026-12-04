import type { PollInterval, PollUnit } from '@/types'

export const POLL_UNITS: PollUnit[] = ['minutes', 'hours', 'days']

/**
 * Короткие подписи осознанно: «мин», «ч», «дн» не надо согласовывать с числом.
 * С полными словами получалось бы «каждые 1 минут» или «каждые 2 сутки» — или пришлось
 * бы тащить в проект плюрализацию ради двух полей.
 */
export const UNIT_LABEL: Record<PollUnit, string> = {
  minutes: 'мин',
  hours: 'ч',
  days: 'дн',
}

const UNIT_MS: Record<PollUnit, number> = {
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
}

export const intervalMs = (p: PollInterval): number => p.every * UNIT_MS[p.unit]

export const samePoll = (a: PollInterval, b: PollInterval): boolean =>
  a.every === b.every && a.unit === b.unit

/** Ошибка поля «сколько» или null. Тексты совпадают с тем, что ответит бэкенд. */
export function validateEvery(raw: string): string | null {
  const value = raw.trim()
  if (!value) return 'Укажите периодичность'
  // type="number" пропускает и «1e3», и «1.5», и минус — проверяем сами.
  if (!/^\d+$/.test(value)) return 'Нужно целое число'
  if (Number(value) < 1) return 'Периодичность должна быть больше нуля'
  return null
}

/**
 * Когда примерно следующий запуск: последний плюс интервал. Точность —
 * до шага планировщика, поэтому в интерфейсе всегда со знаком «≈».
 * null — ещё ни разу не запускался или дата не разобралась.
 */
export function nextRunAt(polledAt: string | null, p: PollInterval): Date | null {
  if (!polledAt) return null
  const last = new Date(polledAt).getTime()
  if (Number.isNaN(last)) return null
  return new Date(last + intervalMs(p))
}
