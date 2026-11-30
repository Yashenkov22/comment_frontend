import type { ReactNode } from 'react'
import s from './Step.module.css'
import { Hint } from '@/components/ui'

export interface StepProps {
  number: number
  title: string
  hint?: string
  /** Бейдж или другая пометка справа от названия. */
  note?: ReactNode
  children: ReactNode
}

/** Карточка шага воронки. */
export function Step({ number, title, hint, note, children }: StepProps) {
  return (
    <div className={s.step}>
      <div className={s.head}>
        <span className={s.num}>{number}</span>
        <span className={s.title}>{title}</span>
        {note}
        <div className="spacer" />
        {hint && <Hint text={hint} />}
      </div>
      <div className={s.body}>{children}</div>
    </div>
  )
}

/** Линия между шагами с подписью условия перехода. */
export function StepLink({ label }: { label?: string }) {
  return (
    <div className={s.link}>
      <span className={s.line} />
      {label && <span className={s.linkLabel}>{label}</span>}
    </div>
  )
}

export function Chain({ children }: { children: ReactNode }) {
  return <div className={s.chain}>{children}</div>
}
