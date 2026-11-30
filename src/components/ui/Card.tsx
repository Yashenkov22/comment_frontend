import type { HTMLAttributes, ReactNode } from 'react'
import s from './Card.module.css'
import { cx } from '@/lib/cx'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(s.card, className)} {...rest} />
}

export function CardHead({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLHeadingElement> & { children: ReactNode }) {
  return (
    <h3 className={cx(s.head, className)} {...rest}>
      {children}
    </h3>
  )
}

export function CardBody({
  flush,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { flush?: boolean }) {
  return <div className={cx(s.body, flush && s.flush, className)} {...rest} />
}
