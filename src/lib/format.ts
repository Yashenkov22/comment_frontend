/** Числа в русской локали: 12 345. */
export const fmt = (v: number): string => v.toLocaleString('ru-RU')

/** Процент без знака, округлённый. */
export const pct = (part: number, total: number): string =>
  total > 0 ? `${Math.round((part / total) * 100)}%` : '—'

/** Относительное изменение в процентах. null — не с чем сравнивать. */
export function delta(current: number, previous: number): number | null {
  if (!previous) return null
  return Math.round(((current - previous) / previous) * 100)
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

export const dayMonth = (iso: string): string => {
  const d = new Date(iso)
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`
}

export const weekday = (iso: string): string => WEEKDAYS[new Date(iso).getDay()] ?? ''

export const PERIOD_LABEL: Record<number, string> = {
  1: 'суткам',
  7: '7 дням',
  30: '30 дням',
}
