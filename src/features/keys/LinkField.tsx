import { useEffect, useState } from 'react'
import s from './LinkField.module.css'
import { Button, Input, Spinner } from '@/components/ui'
import { toLinkValue, validateLink } from './links'

export interface LinkFieldProps {
  value: string | null
  placeholder: string
  disabled?: boolean
  /** Подпись под полем. */
  note?: string
  onSave: (link: string | null) => void
}

/** Поле ссылки с проверкой до отправки: пустое значение означает «нет ссылки». */
export function LinkField({ value, placeholder, disabled, note, onSave }: LinkFieldProps) {
  const [draft, setDraft] = useState(value ?? '')
  useEffect(() => setDraft(value ?? ''), [value])

  const error = validateLink(draft)
  const changed = toLinkValue(draft) !== value

  return (
    <>
      <div className={s.row}>
        <Input
          value={draft}
          placeholder={placeholder}
          spellCheck={false}
          disabled={disabled}
          error={error ?? undefined}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          variant="primary"
          disabled={disabled || Boolean(error) || !changed}
          onClick={() => onSave(toLinkValue(draft))}
        >
          {disabled ? <Spinner /> : 'Сохранить'}
        </Button>
      </div>
      {note && !error && <div className={s.note}>{note}</div>}
    </>
  )
}
