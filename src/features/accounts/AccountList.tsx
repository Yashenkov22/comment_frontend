import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import s from './AccountList.module.css'
import { cx } from '@/lib/cx'
import { Button, Card, GroupDot, Hint, Input, Segmented, StatusDot } from '@/components/ui'
import { highlight, isArchived } from './filter'
import type { FilterState, ListFilter, ListSort } from './filter'
import { dayMonth } from '@/lib/format'
import type { DotTone } from '@/components/ui'
import type { Account, AccountStatus, GroupOption } from '@/types'

export interface AccountListProps {
  /** Уже отфильтрованные и отсортированные аккаунты. */
  accounts: Account[]
  /** Все аккаунты — для счётчиков «N из M» и «Проблемы». */
  total: number
  problems: number
  groups: GroupOption[]
  state: FilterState
  onChange: (patch: Partial<FilterState>) => void
  selectedId: string | null
  onSelect: (id: string) => void
  onQuickJump: () => void
  onAdd: () => void
}

const STATUS_TITLE: Record<DotTone, string> = {
  ok: 'работает',
  warning: 'скоро сломается: сессия или прокси',
  error: 'не работает',
  archived: 'архив',
  disabled: 'опрос выключен',
}

/** На какую точку ложится статус с бэкенда. */
const STATUS_DOT: Record<AccountStatus, DotTone> = {
  ok: 'ok',
  warning: 'warning',
  error: 'error',
  disable: 'disabled',
}

const FILTERS = (problems: number) => [
  { value: 'all' as ListFilter, label: 'Все' },
  {
    value: 'bad' as ListFilter,
    label: (
      <>
        Проблемы{problems > 0 && <b className={s.bad}>{problems}</b>}
      </>
    ),
  },
  { value: 'arch' as ListFilter, label: 'Архив' },
]

// Архив важнее статуса: у архивного аккаунта status может быть любой,
// но в списке он именно архивный.
const tone = (a: Account): DotTone => (isArchived(a) ? 'archived' : STATUS_DOT[a.status])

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

/** Плотный список аккаунтов: поиск, фильтры, сортировка, статус. */
export function AccountList({
  accounts,
  total,
  problems,
  groups,
  state,
  onChange,
  selectedId,
  onSelect,
  onQuickJump,
  onAdd,
}: AccountListProps) {
  const navigate = useNavigate()
  const scroll = useRef<HTMLDivElement>(null)

  // Выбранный аккаунт может оказаться за границей видимой области
  // после перехода с «Обзора» или листания с клавиатуры.
  useEffect(() => {
    scroll.current?.querySelector('[data-on="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedId, accounts])

  const sortButton = (value: ListSort, label: string, right?: boolean) => (
    <button
      type="button"
      className={cx(state.sort === value && s.on, right && s.r)}
      onClick={() => onChange({ sort: value })}
    >
      {label}
      {state.sort === value ? ' ↓' : ''}
    </button>
  )

  return (
    <Card className={s.list}>
      <div className={s.tools}>
        <div className={s.search}>
          <Input
            value={state.query}
            placeholder="Имя или @ник"
            aria-label="Поиск аккаунта"
            onChange={(e) => onChange({ query: e.target.value })}
          />
          <kbd title="Быстрый переход по ID" onClick={onQuickJump}>
            Ctrl K
          </kbd>
        </div>
        <Button variant="primary" title="Подключить аккаунт" onClick={onAdd}>
          +
        </Button>
      </div>

      <div className={s.tools2}>
        <select
          className={s.select}
          value={state.groupId}
          aria-label="Группа"
          onChange={(e) => onChange({ groupId: e.target.value })}
        >
          <option value="all">Все группы · {total}</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} · {g.accountsCount}
            </option>
          ))}
        </select>

        <Segmented
          fill
          options={FILTERS(problems)}
          value={state.filter}
          onChange={(filter) => onChange({ filter })}
          aria-label="Фильтр списка"
        />
      </div>

      <div className={s.head}>
        {sortButton('name', 'Имя')}
        {sortButton('handle', 'Аккаунт')}
        {sortButton('keys', 'Ключи 7д', true)}
        <span />
      </div>

      <div className={s.scroll} ref={scroll}>
        {accounts.length === 0 && <div className={s.empty}>ничего не нашлось</div>}

        {accounts.map((a) => {
          const group = groups.find((g) => g.id === a.groupId)
          const archived = isArchived(a)
          return (
            <button
              key={a.id}
              type="button"
              data-on={a.id === selectedId}
              className={cx(s.row, a.id === selectedId && s.on, archived && s.arc)}
              onClick={() => onSelect(a.id)}
            >
              {/* Без подстановки ника: он стоит в следующей колонке, и две
                  одинаковые клетки рядом только мешали бы читать строку. */}
              <span className={s.name}>
                {a.viewName ? <Marked text={a.viewName} query={state.query} /> : '—'}
              </span>
              <span className={s.handle}>
                <GroupDot color={group?.color ?? 'var(--t4)'} />
                <span className={s.nick}>
                  <Marked text={a.handle} query={state.query} />
                </span>
              </span>
              <span className={s.keys}>
                {archived && a.archivedAt ? dayMonth(a.archivedAt) : (a.keys7d ?? '—')}
              </span>
              <StatusDot
                tone={tone(a)}
                glow={!archived && a.status === 'error'}
                title={STATUS_TITLE[tone(a)]}
              />
            </button>
          )
        })}
      </div>

      <div className={s.foot}>
        <span>
          {accounts.length} из {total}
        </span>
        <button type="button" className={s.addGroup} onClick={() => navigate('/groups')}>
          + группа
          <Hint text="Группу можно создать руками или из кластера INFLUA: тогда в неё сами попадут аккаунты блогеров этого кластера." />
        </button>
      </div>
    </Card>
  )
}
