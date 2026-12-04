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

/** «4 дек 10:20». Пустая строка, если дата не разборалась. */
export function dayMonthTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return `${dayMonth(iso)} ${time}`
}

export const PERIOD_LABEL: Record<number, string> = {
  1: 'суткам',
  7: '7 дням',
  30: '30 дням',
}
