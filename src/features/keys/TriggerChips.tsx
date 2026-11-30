import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import s from './TriggerChips.module.css'

export interface TriggerChipsProps {
  values: string[]
  onChange: (values: string[]) => void
  disabled?: boolean
}

/** Слова, на которые срабатывает ключ. Enter добавляет, × убирает. */
export function TriggerChips({ values, onChange, disabled }: TriggerChipsProps) {
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')

  const commit = () => {
    const word = draft.trim()
    setDraft('')
    setAdding(false)
    if (!word) return
    // Дубликаты бессмысленны: ключ всё равно сработает один раз.
    if (values.some((v) => v.toLowerCase() === word.toLowerCase())) return
    onChange([...values, word])
  }

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commit()
    }
    if (e.key === 'Escape') {
      setDraft('')
      setAdding(false)
    }
  }

  return (
    <div className={s.chips}>
      {values.map((word) => (
        <span key={word} className={s.chip}>
          {word}
          <button
            type="button"
            className={s.remove}
            disabled={disabled || values.length <= 1}
            title={values.length <= 1 ? 'Нужно хотя бы одно слово' : 'Убрать слово'}
            onClick={() => onChange(values.filter((v) => v !== word))}
          >
            ✕
          </button>
        </span>
      ))}

      {adding ? (
        <input
          autoFocus
          className={s.input}
          value={draft}
          placeholder="слово"
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          onBlur={commit}
        />
      ) : (
        <button type="button" className={s.ghost} disabled={disabled} onClick={() => setAdding(true)}>
          + слово
        </button>
      )}
    </div>
  )
}
