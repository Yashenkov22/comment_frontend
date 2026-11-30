import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import s from './Input.module.css'
import { cx } from '@/lib/cx'

// size у нативного input — число (ширина в символах), нам нужен размер оформления
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  size?: 'md' | 'lg'
  wrapClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, size = 'md', className, wrapClassName, id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId

  const input = (
    <input
      ref={ref}
      id={inputId}
      className={cx(s.inp, size === 'lg' && s.lg, error && s.invalid, className)}
      aria-invalid={error ? true : undefined}
      aria-errormessage={error ? `${inputId}-err` : undefined}
      {...rest}
    />
  )

  if (!label && !error) return input

  return (
    <div className={cx(s.field, wrapClassName)}>
      {label && (
        <label className={s.label} htmlFor={inputId}>
          {label}
          {hint}
        </label>
      )}
      {input}
      {error && (
        <span className={s.error} id={`${inputId}-err`}>
          {error}
        </span>
      )}
    </div>
  )
})
