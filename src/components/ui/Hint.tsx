import { useCallback, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import s from './Hint.module.css'
import { cx } from '@/lib/cx'

const GAP = 6
const WIDTH = 300

/**
 * Знак «?» с подсказкой. В концепте это был CSS-тултип на ::after,
 * здесь — портал: не обрезается контейнерами со скроллом и доступен с клавиатуры.
 */
export function Hint({ text, className }: { text: string; className?: string }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const ref = useRef<HTMLButtonElement>(null)
  const id = useId()

  const show = useCallback(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const left = Math.min(
      Math.max(12, r.right - WIDTH + 8),
      Math.max(12, window.innerWidth - WIDTH - 12),
    )
    setPos({ top: r.bottom + GAP, left })
  }, [])

  const hide = useCallback(() => setPos(null), [])

  return (
    <>
      <button
        ref={ref}
        type="button"
        className={cx(s.mark, className)}
        data-open={pos ? 'true' : 'false'}
        aria-label="Подсказка"
        aria-describedby={pos ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => {
          e.preventDefault()
          if (pos) hide()
          else show()
        }}
      >
        ?
      </button>
      {pos &&
        createPortal(
          <span id={id} role="tooltip" className={s.tip} style={pos}>
            {text}
          </span>,
          document.body,
        )}
    </>
  )
}
