import s from './AccountHeader.module.css'
import { Badge, Button, GroupDot, Hint, Toggle } from '@/components/ui'
import { dayMonth } from '@/lib/format'
import { isArchived } from './filter'
import { avatarStyle } from './avatar'
import type { BadgeTone } from '@/components/ui'
import type { Account, AccountStatus, GroupOption } from '@/types'

export interface AccountHeaderProps {
  account: Account
  group?: GroupOption
  /** Позиция в текущем отфильтрованном списке, 1-based. 0 — нет в списке. */
  position: number
  totalInList: number
  onStep: (delta: number) => void
  /** Архивация и тумблер бота идут на бэкенд, поэтому их держит страница. */
  onArchive: (archived: boolean) => void
  onBot: (active: boolean) => void
  /** Запрос в полёте: кнопки блокируются, чтобы не отправить дважды. */
  busy?: boolean
}

const STATUS = {
  ok: { tone: 'green', text: 'Работает' },
  warning: { tone: 'yellow', text: 'Скоро сломается' },
  error: { tone: 'red', text: 'Не работает' },
} as const satisfies Record<AccountStatus, { tone: BadgeTone; text: string }>

/** Шапка карточки: кто это, где он в списке и что с ним можно сделать. */
export function AccountHeader({
  account,
  group,
  position,
  totalInList,
  onStep,
  onArchive,
  onBot,
  busy,
}: AccountHeaderProps) {
  const archived = isArchived(account)
  const status = STATUS[account.status]

  return (
    <div className={s.head}>
      <span className={s.idb}>{account.id}</span>
      <span className={s.ava} style={avatarStyle(account)} />

      <div className={s.who}>
        <h2>{account.viewName ?? account.handle}</h2>
        <div className={s.meta}>
          <GroupDot color={group?.color ?? 'var(--t4)'} />
          {group?.name ?? 'Без группы'}
          {account.viewName && <span className={s.nick}>{account.handle}</span>}
        </div>
      </div>

      <div className={s.stepper}>
        <Button size="sm" disabled={position <= 1} onClick={() => onStep(-1)} aria-label="Предыдущий аккаунт">
          ‹
        </Button>
        <span>
          {position === 0 ? '—' : position} / {totalInList}
        </span>
        <Button
          size="sm"
          disabled={position === 0 || position >= totalInList}
          onClick={() => onStep(1)}
          aria-label="Следующий аккаунт"
        >
          ›
        </Button>
        <Hint text="Соседи по текущему фильтру списка: группа, статус, поиск. Alt+← и Alt+→ листают с клавиатуры." />
      </div>

      <div className={s.actions}>
        {archived ? (
          <>
            <Badge>
              архив с {account.archivedAt ? dayMonth(account.archivedAt) : '—'}
            </Badge>
            <Button disabled={busy} onClick={() => onArchive(false)}>
              Вернуть из архива
            </Button>
          </>
        ) : (
          <>
            <Badge tone={status.tone}>{status.text}</Badge>
            <Toggle
              checked={account.botActive}
              disabled={busy}
              onChange={onBot}
              aria-label="Бот отвечает"
            />
            <Button disabled={busy} onClick={() => onArchive(true)}>
              В архив
            </Button>
          </>
        )}
        <Hint text="Архив: бот перестаёт отвечать, аккаунт уходит из обзора и из списка в раздел «Архив». Статистика сохраняется, её можно открыть здесь за любой прошлый период." />
      </div>
    </div>
  )
}
