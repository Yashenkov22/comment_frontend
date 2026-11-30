import type { ReactNode } from 'react'
import s from './PageHead.module.css'
import { Hint } from '@/components/ui'

/** Шапка экрана: заголовок, подсказка и блок управления справа. */
export function PageHead({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children?: ReactNode
}) {
  return (
    <div className={s.head}>
      <h1>{title}</h1>
      {hint && <Hint text={hint} />}
      {children && <div className={s.tools}>{children}</div>}
    </div>
  )
}
