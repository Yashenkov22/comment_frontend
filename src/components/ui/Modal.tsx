import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import s from './Modal.module.css'

export interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Кнопки внизу. */
  footer?: ReactNode
}

/** Диалог поверх экрана: Esc и клик по фону закрывают. */
export function Modal({ title, onClose, children, footer }: ModalProps) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Фокус внутрь диалога: иначе Tab уводит на страницу под ним.
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('input, select, button')?.focus()
  }, [])

  return createPortal(
    <div
      className={s.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={s.box} role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <div className={s.head}>
          <h2>{title}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="Закрыть">
            ✕
          </button>
        </div>
        <div className={s.body}>{children}</div>
        {footer && <div className={s.foot}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
