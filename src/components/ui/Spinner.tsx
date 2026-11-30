import s from './Spinner.module.css'
import { cx } from '@/lib/cx'

export function Spinner({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return <span className={cx(s.spinner, size === 'lg' && s.lg)} aria-hidden />
}

export function Loading({ text = 'загрузка…' }: { text?: string }) {
  return (
    <div className={s.block} role="status">
      <Spinner />
      {text}
    </div>
  )
}
