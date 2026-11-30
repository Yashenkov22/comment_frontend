import s from './Funnel.module.css'
import { cx } from '@/lib/cx'
import { fmt } from '@/lib/format'
import type { FunnelStep } from '@/types'

/** «Путь по шагам»: сколько людей дошло до каждого шага. */
export function Funnel({ steps, base }: { steps: FunnelStep[]; base: number }) {
  return (
    <div className={s.funnel}>
      {steps.map((step) => (
        <div key={step.label} className={cx(s.row, step.loss && s.loss)}>
          <span className={s.label}>{step.label}</span>
          <div className={s.bar}>
            <i style={{ width: base > 0 ? `${Math.min(100, (step.value / base) * 100)}%` : 0 }} />
          </div>
          <span className={s.value}>{fmt(step.value)}</span>
          <span className={s.note}>{step.note}</span>
        </div>
      ))}
    </div>
  )
}
