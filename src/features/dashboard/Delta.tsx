import s from './Delta.module.css'
import { cx } from '@/lib/cx'
import { delta } from '@/lib/format'

/**
 * Сравнение с прошлым периодом. inverse — для метрик, где рост плохой
 * («не доставлено»): тогда зелёное падение, красный рост.
 */
export function Delta({
  current,
  previous,
  inverse,
}: {
  current: number
  previous: number
  inverse?: boolean
}) {
  const p = delta(current, previous)

  if (p === null) return <span className={cx(s.dl, s.nt)}>—</span>
  if (p === 0) return <span className={cx(s.dl, s.nt)}>0%</span>

  const good = inverse ? p < 0 : p > 0
  return (
    <span className={cx(s.dl, good ? s.up : s.dn)}>
      {p > 0 ? '▲' : '▼'} {Math.abs(p)}%
    </span>
  )
}
