import s from './Toggle.module.css'
import { cx } from '@/lib/cx'
import type { ReactNode } from 'react'

export interface ToggleProps {
  checked: boolean
  onChange?: (checked: boolean) => void
  label?: ReactNode
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  className,
  'aria-label': ariaLabel,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled || !onChange}
      className={cx(s.wrap, className)}
      onClick={() => onChange?.(!checked)}
    >
      <span className={cx(s.track, !checked && s.off)} />
      {label}
    </button>
  )
}
