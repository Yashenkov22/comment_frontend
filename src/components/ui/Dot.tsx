import s from './Dot.module.css'
import { cx } from '@/lib/cx'

export type DotTone = 'ok' | 'warning' | 'error' | 'archived' | 'disabled'

export function StatusDot({
  tone,
  glow,
  title,
  className,
}: {
  tone: DotTone
  glow?: boolean
  title?: string
  className?: string
}) {
  return <span className={cx(s.dot, s[tone], glow && s.glow, className)} title={title} />
}

/** Цветной квадратик группы. */
export function GroupDot({ color, className }: { color: string; className?: string }) {
  return <span className={cx(s.square, className)} style={{ background: color }} />
}
