import { useState } from 'react'
import s from './GroupEditor.module.css'
import { cx } from '@/lib/cx'
import { Button, Input, Modal, Spinner } from '@/components/ui'
import { DEFAULT_GROUP_COLOR, GROUP_COLORS } from './colors'
import { api, errorText } from '@/api'
import type { GroupSummary } from '@/types'

export function NewGroupDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (group: GroupSummary) => void
}) {
  const [name, setName] = useState('')
  const [color, setColor] = useState<string>(DEFAULT_GROUP_COLOR)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const canSubmit = name.trim().length > 0 && !pending

  async function submit() {
    if (!canSubmit) return
    setPending(true)
    setError(null)
    try {
      onCreated(await api.groups.create({ name: name.trim(), color }))
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal
      title="Новая группа"
      onClose={onClose}
      footer={
        <>
          <div className="spacer" />
          <Button onClick={onClose} disabled={pending}>
            Отмена
          </Button>
          <Button variant="primary" disabled={!canSubmit} onClick={() => void submit()}>
            {pending ? <Spinner /> : null}
            {pending ? 'Создаём…' : 'Создать'}
          </Button>
        </>
      }
    >
      {error && (
        <div className={s.alert} role="alert">
          {error}
        </div>
      )}

      <div className={s.field}>
        <Input
          label="Название"
          autoFocus
          value={name}
          placeholder="Суставы 60+"
          disabled={pending}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className={s.field}>
        <span className={s.label}>Цвет</span>
        <div className={s.swatches}>
          {GROUP_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={cx(s.swatch, c === color && s.on)}
              style={{ background: c }}
              disabled={pending}
              aria-label={`Цвет ${c}`}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>

      <div className={s.note}>
        Аккаунты добавите после создания — в редакторе справа.
      </div>
    </Modal>
  )
}
