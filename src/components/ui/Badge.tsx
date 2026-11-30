import type { HTMLAttributes } from 'react'
import s from './Badge.module.css'
import { cx } from '@/lib/cx'

export type BadgeTone = 'green' | 'blue' | 'yellow' | 'red' | 'neutral' | 'accent'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return <span className={cx(s.badge, s[tone], className)} {...rest} />
}
