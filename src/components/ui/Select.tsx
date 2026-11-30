import { useId } from 'react'
import type { ReactNode, SelectHTMLAttributes } from 'react'
import s from './Select.module.css'
import { cx } from '@/lib/cx'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode
  error?: string
  /** Подпись под полем: подсказка или состояние загрузки. */
  note?: ReactNode
}

export function Select({ label, error, note, className, id, children, ...rest }: SelectProps) {
  const autoId = useId()
  const selectId = id ?? autoId

  return (
    <div className={s.field}>
      {label && (
        <label className={s.label} htmlFor={selectId}>
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cx(s.select, error && s.invalid, className)}
        aria-invalid={error ? true : undefined}
        {...rest}
      >
        {children}
      </select>
      {error && <span className={s.error}>{error}</span>}
      {!error && note && <span className={s.note}>{note}</span>}
    </div>
  )
}
