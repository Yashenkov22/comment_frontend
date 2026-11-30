import s from './Segmented.module.css'
import { cx } from '@/lib/cx'
import type { ReactNode } from 'react'

export interface SegmentedOption<T extends string | number> {
  value: T
  label: ReactNode
  disabled?: boolean
  title?: string
}

export interface SegmentedProps<T extends string | number> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  fill?: boolean
  className?: string
  'aria-label'?: string
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  fill,
  className,
  'aria-label': ariaLabel,
}: SegmentedProps<T>) {
  return (
    <div className={cx(s.seg, fill && s.fill, className)} role="tablist" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          disabled={o.disabled}
          title={o.title}
          className={cx(s.opt, o.value === value && s.on)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
