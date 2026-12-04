import { useEffect, useMemo, useState } from 'react'
import s from './QuickJump.module.css'
import { cx } from '@/lib/cx'
import { GroupDot, Input } from '@/components/ui'
import { highlight, isArchived, matches, rank } from './filter'
import type { Account, GroupOption } from '@/types'

const LIMIT = 8

function Marked({ text, query }: { text: string; query: string }) {
  const [before, hit, after] = highlight(text, query)
  if (!hit) return <>{text}</>
  return (
    <>
      {before}
      <mark>{hit}</mark>
      {after}
    </>
  )
}

/** Быстрый переход по ID или нику: Ctrl+K, Enter — открыть, Esc — закрыть. */
export function QuickJump({
  accounts,
  groups,
  onPick,
  onClose,
}: {
  accounts: Account[]
  groups: GroupOption[]
  onPick: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)

  const results = useMemo(() => {
    const q = query.trim()
    const list = q
      ? accounts
          // withId: здесь, в отличие от списка, поиск по ID нужен — это весь смысл Ctrl+K
          .filter((a) => matches(a, q, true))
          .sort((a, b) => rank(a, q, true) - rank(b, q, true))
      : accounts
    return list.slice(0, LIMIT)
  }, [accounts, query])

  useEffect(() => setCursor(0), [query])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setCursor((c) => Math.min(c + 1, results.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setCursor((c) => Math.max(c - 1, 0))
      }
      if (e.key === 'Enter') {
        const pick = results[cursor]
        if (pick) onPick(pick.id)
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [results, cursor, onPick, onClose])

  return (
    <div
      className={s.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Быстрый переход"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={s.box}>
        <Input
          autoFocus
          value={query}
          placeholder="ID или ник: J014, 35, rose"
          aria-label="ID или ник"
          onChange={(e) => setQuery(e.target.value)}
        />

        {results.length === 0 ? (
          <div className={s.empty}>нет такого ID</div>
        ) : (
          results.map((a, i) => {
            const group = groups.find((g) => g.id === a.groupId)
            return (
              <button
                key={a.id}
                type="button"
                className={cx(s.row, i === cursor && s.on)}
                onMouseEnter={() => setCursor(i)}
                onClick={() => onPick(a.id)}
              >
                <span className={s.id}>
                  <Marked text={a.id} query={query} />
                </span>
                <span>
                  <Marked text={a.handle} query={query} />
                </span>
                <span className={s.group}>
                  <GroupDot color={group?.color ?? 'var(--t4)'} />
                  {group?.name ?? 'Без группы'}
                  {isArchived(a) ? ' · архив' : ''}
                </span>
              </button>
            )
          })
        )}

        <div className={s.hint}>Enter — открыть · Esc — закрыть</div>
      </div>
    </div>
  )
}
