import type { HTMLAttributes, TableHTMLAttributes } from 'react'
import s from './Table.module.css'
import { cx } from '@/lib/cx'

/** Базовая таблица: типографика и линии из концепта. */
export function Table({ className, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cx(s.table, className)} {...rest} />
}

/** Горизонтальный скролл для узких экранов. */
export function TableWrap({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(s.wrap, className)} {...rest} />
}

/** Класс выравнивания по правому краю для th/td. */
export const alignRight = 'r'
