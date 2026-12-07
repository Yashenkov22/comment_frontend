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
  /** Архивация и тумблер опроса идут на бэкенд, поэтому их держит страница. */
  onArchive: (archived: boolean) => void
  /**
   * accounts.is_active — плановый опрос аккаунта. Приходит отдельно от account:
   * GET /api/accounts этого поля не отдаёт, оно есть только в карточке.
   * null — карточка ещё грузится или не загрузилась.
   */
  isActive: boolean | null
  onActive: (active: boolean) => void
  /** Запрос в полёте: кнопки блокируются, чтобы не отправить дважды. */
  busy?: boolean
}

const STATUS = {
  ok: { tone: 'green', text: 'Работает' },
  warning: { tone: 'yellow', text: 'Скоро сломается' },
  error: { tone: 'red', text: 'Не работает' },
  disable: { tone: 'neutral', text: 'Выключен' },
} as const satisfies Record<AccountStatus, { tone: BadgeTone; text: string }>

/** Шапка карточки: кто это, где он в списке и что с ним можно сделать. */
export function AccountHeader({
  account,
  group,
  position,
  totalInList,
  onStep,
  onArchive,
  isActive,
  onActive,
  busy,
}: AccountHeaderProps) {
  const archived = isArchived(account)
  /**
   * Выключенный опрос показываем сразу по тумблеру, не дожидаясь status с сервера:
   * бейдж должен меняться в тот же момент, что и сам тумблер. Если бэкенд
   * уже ставит status = 'disable' сам, результат тот же, так что лишним не будет.
   */
  const status = STATUS[isActive === false ? 'disable' : account.status]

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
              checked={isActive ?? false}
              // Пока карточка не пришла, истинного значения мы не знаем и показываем
              // выключенным. Клик в этот момент отправил бы на сервер выдуманное состояние.
              disabled={busy || isActive === null}
              onChange={onActive}
              aria-label="Плановый опрос аккаунта"
            />
            <Button disabled={busy} onClick={() => onArchive(true)}>
              В архив
            </Button>
          </>
        )}
        <Hint text="Тумблер: ходит ли бэкенд в этот аккаунт по расписанию за чатами и комментариями. Выключенный останавливает плановый опрос, но уже начатый и уже поставленные в очередь ответы доработают. Архив: аккаунт уходит из обзора и из списка в раздел «Архив»; статистика сохраняется." />
      </div>
    </div>
  )
}
