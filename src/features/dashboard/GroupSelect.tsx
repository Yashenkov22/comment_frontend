import { useEffect, useRef, useState } from 'react'
import s from './GroupSelect.module.css'
import { cx } from '@/lib/cx'
import { GroupDot } from '@/components/ui'
import type { GroupOption } from '@/types'

export interface GroupSelectProps {
  groups: GroupOption[]
  /** 'all' — свод по всем группам. */
  value: string | 'all'
  onChange: (value: string | 'all') => void
  /** Сколько аккаунтов в расчёте по всем группам. */
  totalCount: number
}

/** Переключатель группы: управляет всем экраном обзора. */
export function GroupSelect({ groups, value, onChange, totalCount }: GroupSelectProps) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onDocClick = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = groups.find((g) => g.id === value)

  const pick = (id: string | 'all') => {
    onChange(id)
    setOpen(false)
  }

  return (
    <div className={s.wrap} ref={wrap}>
      <button
        type="button"
        className={s.btn}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <small>ГРУППА</small>
        <GroupDot color={current?.color ?? 'var(--acc)'} />
        <span>{current?.name ?? 'Все группы'}</span>
        <i aria-hidden>▾</i>
      </button>

      {open && (
        <div className={s.menu} role="listbox">
          <button
            type="button"
            role="option"
            aria-selected={value === 'all'}
            className={cx(s.item, value === 'all' && s.on)}
            onClick={() => pick('all')}
          >
            <GroupDot color="var(--acc)" />
            Все группы
            <span className={s.n}>{totalCount}</span>
          </button>

          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="option"
              aria-selected={value === g.id}
              className={cx(s.item, value === g.id && s.on)}
              onClick={() => pick(g.id)}
            >
              <GroupDot color={g.color} />
              {g.name}
              <span className={s.n}>{g.accountsCount}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
