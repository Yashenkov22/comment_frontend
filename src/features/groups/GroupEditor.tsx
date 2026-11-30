import { useEffect, useMemo, useState } from 'react'
import s from './GroupEditor.module.css'
import { cx } from '@/lib/cx'
import { Button, Card, CardBody, CardHead, Hint, Input, Spinner } from '@/components/ui'
import { GROUP_COLORS } from './colors'
import { NO_GROUP } from '@/api/dto/overview'
import { fmt } from '@/lib/format'
import type { Account, GroupSummary } from '@/types'

export interface GroupEditorProps {
  group: GroupSummary
  /** Все аккаунты: из них набирается состав группы. */
  accounts: Account[]
  busy: boolean
  error: string | null
  onRename: (name: string) => void
  onRecolor: (color: string) => void
  onAdd: (accountIds: string[]) => void
  onRemoveAccount: (accountId: string) => void
  onDelete: () => void
}

/** Правка группы: имя, цвет, состав, удаление. */
export function GroupEditor({
  group,
  accounts,
  busy,
  error,
  onRename,
  onRecolor,
  onAdd,
  onRemoveAccount,
  onDelete,
}: GroupEditorProps) {
  const [name, setName] = useState(group.name)
  useEffect(() => setName(group.name), [group.id, group.name])

  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  useEffect(() => {
    setPicked(new Set())
    setQuery('')
  }, [group.id])

  const [confirmDelete, setConfirmDelete] = useState(false)
  useEffect(() => setConfirmDelete(false), [group.id])

  const members = useMemo(
    () =>
      accounts
        .filter((a) => a.groupId === group.id)
        .sort((a, b) => a.handle.localeCompare(b.handle, 'en', { numeric: true })),
    [accounts, group.id],
  )

  /** Кандидаты: все, кого в группе ещё нет. Поиск по нику. */
  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '')
    return accounts
      .filter((a) => a.groupId !== group.id)
      .filter((a) => !q || a.handle.toLowerCase().includes(q))
      .sort((a, b) => a.handle.localeCompare(b.handle, 'en', { numeric: true }))
      .slice(0, 50)
  }, [accounts, group.id, query])

  const archivedCount = members.filter((a) => a.archivedAt !== null).length

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const nameChanged = name.trim() !== group.name && name.trim().length > 0

  return (
    <Card className={s.editor}>
      <CardHead>Группа</CardHead>
      <CardBody>
        {error && (
          <div className={s.alert} role="alert">
            {error}
          </div>
        )}

        <div className={s.field}>
          <span className={s.label}>Название</span>
          <div className={s.nameRow}>
            <Input
              value={name}
              disabled={busy}
              onChange={(e) => setName(e.target.value)}
            />
            <Button
              variant="primary"
              disabled={busy || !nameChanged}
              onClick={() => onRename(name.trim())}
            >
              {busy ? <Spinner /> : 'Сохранить'}
            </Button>
          </div>
        </div>

        <div className={s.field}>
          <span className={s.label}>Цвет</span>
          <div className={s.swatches}>
            {GROUP_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={cx(s.swatch, color === group.color && s.on)}
                style={{ background: color }}
                disabled={busy}
                aria-label={`Цвет ${color}`}
                onClick={() => onRecolor(color)}
              />
            ))}
          </div>
        </div>

        <div className={s.field}>
          <span className={s.label}>
            Добавить аккаунты
            <Hint text="Поиск по нику. Аккаунт из другой группы перейдёт сюда: аккаунт состоит ровно в одной группе." />
          </span>
          <Input
            value={query}
            placeholder="ник аккаунта"
            disabled={busy}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className={s.picker}>
            {candidates.length === 0 && <div className={s.empty}>Ничего не нашлось.</div>}
            {candidates.map((a) => (
              <button
                key={a.id}
                type="button"
                className={cx(s.candidate, picked.has(a.id) && s.on)}
                onClick={() => toggle(a.id)}
              >
                <span className={s.check}>{picked.has(a.id) ? '✓' : ''}</span>
                <span className={s.nick}>{a.viewName ?? a.handle}</span>
                <span className={s.group}>
                  {a.groupId === NO_GROUP ? 'без группы' : 'в другой группе'}
                </span>
              </button>
            ))}
          </div>

          <div className={s.actions}>
            <Button
              variant="primary"
              disabled={busy || picked.size === 0}
              onClick={() => onAdd([...picked])}
            >
              {busy ? <Spinner /> : `Добавить ${picked.size || ''}`}
            </Button>
            {picked.size > 0 && (
              <Button disabled={busy} onClick={() => setPicked(new Set())}>
                Снять выбор
              </Button>
            )}
          </div>
        </div>

        <div className={s.field}>
          <span className={s.label}>
            {/* Считаем как в таблице: активные отдельно от архивных,
                иначе числа на двух половинах экрана не сходятся. */}
            Аккаунты группы · {fmt(members.length - archivedCount)}
            {archivedCount > 0 && ` + ${fmt(archivedCount)} архив`}
          </span>
          <div className={s.members}>
            {members.length === 0 && <div className={s.empty}>Пусто.</div>}
            {members.map((a) => (
              <div key={a.id} className={cx(s.member, a.archivedAt && s.arc)}>
                <span className={s.nick}>{a.viewName ?? a.handle}</span>
                <span className={s.keys}>{a.archivedAt ? 'архив' : a.keys7d}</span>
                <button
                  type="button"
                  className={s.remove}
                  title="Убрать из группы"
                  disabled={busy}
                  onClick={() => onRemoveAccount(a.id)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={s.danger}>
          {confirmDelete ? (
            <span className={s.confirm}>
              Удалить группу «{group.name}»?
              <Button variant="danger" disabled={busy} onClick={onDelete}>
                Да, удалить
              </Button>
              <Button disabled={busy} onClick={() => setConfirmDelete(false)}>
                Отмена
              </Button>
            </span>
          ) : (
            <>
              <Button variant="danger" disabled={busy} onClick={() => setConfirmDelete(true)}>
                Удалить группу
              </Button>
              <span className={s.note}>Аккаунты не удалятся — уйдут в «Без группы».</span>
            </>
          )}
        </div>
      </CardBody>
    </Card>
  )
}
