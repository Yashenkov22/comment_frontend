import type { ReactNode } from 'react'
import s from './KpiCard.module.css'
import { cx } from '@/lib/cx'
import { Card, Hint } from '@/components/ui'
import { delta, fmt, PERIOD_LABEL } from '@/lib/format'

export interface KpiCardProps {
  label: string
  hint?: string
  value: number
  previous: number
  /** Период сравнения в днях — подписывается под изменением. */
  period: number
  sub?: ReactNode
  /** Рост метрики — это плохо. */
  inverse?: boolean
  /** Красное значение: метрика сама по себе негативная. */
  danger?: boolean
}

export function KpiCard({
  label,
  hint,
  value,
  previous,
  period,
  sub,
  inverse,
  danger,
}: KpiCardProps) {
  const p = delta(value, previous)
  const good = p === null || p === 0 ? null : inverse ? p < 0 : p > 0

  return (
    <Card className={s.kpi}>
      <div className={s.l}>
        {label}
        {hint && <Hint text={hint} />}
      </div>
      <div className={cx(s.v, danger && s.danger)}>{fmt(value)}</div>
      <div className={cx(s.d, good === null ? s.nt : good ? s.up : s.dn)}>
        {p === null
          ? 'нет данных для сравнения'
          : p === 0
            ? '= как раньше'
            : `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}%`}
        {p !== null && (
          <span className={s.to}> к прошлым {PERIOD_LABEL[period] ?? `${period} дням`}</span>
        )}
      </div>
      {sub && <div className={s.sub}>{sub}</div>}
    </Card>
  )
}

export function KpiGrid({ wide, children }: { wide?: boolean; children: ReactNode }) {
  return <div className={cx(s.grid, wide && s.grid5)}>{children}</div>
}
