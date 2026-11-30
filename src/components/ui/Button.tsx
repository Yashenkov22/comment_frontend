import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import s from './Button.module.css'
import { cx } from '@/lib/cx'

type Variant = 'default' | 'primary' | 'danger' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
}

const variantClass: Record<Variant, string | undefined> = {
  default: undefined,
  primary: s.primary,
  danger: s.danger,
  ghost: s.ghost,
}

const sizeClass: Record<Size, string | undefined> = {
  sm: s.sm,
  md: undefined,
  lg: s.lg,
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', size = 'md', block, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(s.btn, variantClass[variant], sizeClass[size], block && s.block, className)}
      {...rest}
    />
  )
})
