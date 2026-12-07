import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import s from './AccountsPage.module.css'
import { cx } from '@/lib/cx'
import { PageHead } from '@/components/layout/PageHead'
import { Loading } from '@/components/ui'
import { AccountList } from '@/features/accounts/AccountList'
import { AccountHeader } from '@/features/accounts/AccountHeader'
import { QuickJump } from '@/features/accounts/QuickJump'
import { AddAccountDialog } from '@/features/accounts/AddAccountDialog'
import { StatsPane } from '@/features/accounts/StatsPane'
import { KeysPane } from '@/features/keys/KeysPane'
import { DmFunnelPane } from '@/features/keys/DmFunnelPane'
import { SetupPane } from '@/features/accounts/SetupPane'
import { isProblem, selectAccounts } from '@/features/accounts/filter'
import type { FilterState } from '@/features/accounts/filter'
import { useAppMeta } from '@/app/useAppMeta'
import { useRequest } from '@/lib/useRequest'
import { api, errorText } from '@/api'
import type { PeriodDays } from '@/types'

type SubTab = 'stat' | 'keys' | 'dm' | 'setup'

const SUBTABS: Array<{ id: SubTab; label: string; count?: number }> = [
  { id: 'stat', label: 'Статистика' },
  { id: 'keys', label: 'Ключи' },
  { id: 'dm', label: 'Воронка директа' },
  { id: 'setup', label: 'Подключение' },
]

const INITIAL: FilterState = { filter: 'all', groupId: 'all', sort: 'handle', query: '' }

export default function AccountsPage() {
  const { accounts, groups, loading, reload } = useAppMeta()
  const [params, setParams] = useSearchParams()

  const [state, setState] = useState<FilterState>(INITIAL)
  const [tab, setTab] = useState<SubTab>('stat')
  const [period, setPeriod] = useState<PeriodDays>(7)
  const [jumpOpen, setJumpOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const selectedId = params.get('id')
  const visible = useMemo(() => selectAccounts(accounts, state), [accounts, state])
  const selected = accounts.find((a) => a.id === selectedId) ?? null

  /**
   * Карточка выбранного аккаунта нужна шапке ради is_active: в строке
   * списка (GET /api/accounts) этого поля нет, оно только в GET /api/accounts/{id}.
   *
   * cardVersion бампается с двух сторон — и тумблером здесь, и правками в
   * «Подключении», — и входит в deps обоих запросов. Одно и то же поле
   * видно в двух местах одного экрана, и рассинхрон здесь хуже лишнего GET.
   */
  const [cardVersion, setCardVersion] = useState(0)
  const refreshCard = useCallback(() => setCardVersion((v) => v + 1), [])

  const card = useRequest(
    () => (selectedId ? api.accounts.details(selectedId) : Promise.resolve(null)),
    [selectedId, cardVersion],
  )

  /** Выбор живёт в адресе: ссылка с «Обзора» и перезагрузка сохраняют аккаунт. */
  const select = useCallback(
    (id: string) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('id', id)
        return next
      })
    },
    [setParams],
  )

  // Без выбора показываем первый аккаунт списка, чтобы экран не был пустым.
  useEffect(() => {
    if (selectedId || visible.length === 0) return
    const first = visible[0]
    if (first) select(first.id)
  }, [selectedId, visible, select])

  /**
   * Переход на архивный аккаунт извне (ссылка с «Обзора», Ctrl+K) переключает
   * список на «Архив», иначе открывается пустой список.
   *
   * Делаем это ровно один раз на смену аккаунта: иначе эффект возвращал бы
   * фильтр обратно каждый раз, когда пользователь сам жмёт «Все» или
   * «Проблемы», и переключатель залипал бы на «Архиве».
   */
  const adjustedFor = useRef<string | null>(null)

  useEffect(() => {
    if (!selected) return
    if (adjustedFor.current === selected.id) return

    adjustedFor.current = selected.id
    if (selected.archivedAt !== null && state.filter !== 'arch') {
      setState((prev) => ({ ...prev, filter: 'arch' }))
    }
  }, [selected, state.filter])

  const position = selected ? visible.findIndex((a) => a.id === selected.id) + 1 : 0

  const step = useCallback(
    (delta: number) => {
      if (position === 0) return
      const next = visible[position - 1 + delta]
      if (next) select(next.id)
    },
    [position, visible, select],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setJumpOpen(true)
        return
      }
      if (!e.altKey) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        step(-1)
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        step(1)
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [step])

  /**
   * Архивация и тумблер меняют данные на сервере. Перечитываем и список, и
   * карточку: archived_at живёт в строке списка, is_active — только в карточке,
   * а разбирать здесь, кто из двух вызвал действие, не стоит одного лишнего GET.
   */
  const runAction = useCallback(
    async (action: () => Promise<unknown>) => {
      setBusy(true)
      setActionError(null)
      try {
        await action()
        reload()
        refreshCard()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusy(false)
      }
    },
    [reload, refreshCard],
  )

  const activeCount = accounts.filter((a) => a.archivedAt === null).length
  const problems = accounts.filter(isProblem).length
  const group = groups.find((g) => g.id === selected?.groupId)

  return (
    <section>
      <PageHead
        title="Аккаунты"
        hint="Слева список подключённых аккаунтов, справа карточка выбранного. Ctrl+K — переход по ID, Alt+← и Alt+→ — соседний аккаунт."
      />

      <div className={s.layout}>
        <AccountList
          accounts={visible}
          total={activeCount}
          problems={problems}
          groups={groups}
          state={state}
          onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
          selectedId={selectedId}
          onSelect={select}
          onQuickJump={() => setJumpOpen(true)}
          onAdd={() => setAddOpen(true)}
        />

        <div>
          {loading && !selected && <Loading text="загружаем аккаунты…" />}

          {!loading && !selected && (
            <div className={s.empty}>Аккаунт не выбран — выберите его в списке слева.</div>
          )}

          {selected && (
            <>
              <AccountHeader
                account={selected}
                group={group}
                position={position}
                totalInList={visible.length}
                onStep={step}
                busy={busy}
                onArchive={(archived) =>
                  void runAction(() => api.accounts.setArchived(selected.id, archived))
                }
                isActive={card.data?.isActive ?? null}
                onActive={(active) =>
                  void runAction(() => api.accounts.update(selected.id, { isActive: active }))
                }
              />

              {/* Ошибка загрузки карточки тоже сюда: без неё тумблер опроса остаётся
                  заблокированным и выглядит просто сломанным. */}
              {(actionError ?? card.error) && (
                <div className={s.actionError} role="alert">
                  {actionError ?? card.error}
                </div>
              )}

              <div className={s.subtabs} role="tablist">
                {SUBTABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={cx(tab === t.id && s.on)}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {tab === 'stat' && (
                <StatsPane account={selected} period={period} onPeriod={setPeriod} />
              )}

              {tab === 'keys' && <KeysPane accountId={selected.id} />}

              {tab === 'dm' && <DmFunnelPane accountId={selected.id} />}

              {tab === 'setup' && (
                <SetupPane
                  accountId={selected.id}
                  groups={groups}
                  refreshKey={cardVersion}
                  onChanged={() => {
                    reload()
                    refreshCard()
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>

      {addOpen && (
        <AddAccountDialog
          groups={groups}
          onClose={() => setAddOpen(false)}
          onCreated={(account) => {
            setAddOpen(false)
            // Новый аккаунт активен, поэтому показываем его под фильтром «Все».
            setState((prev) => ({ ...prev, filter: 'all', query: '' }))
            reload()
            select(account.id)
          }}
        />
      )}

      {jumpOpen && (
        <QuickJump
          accounts={accounts}
          groups={groups}
          onPick={(id) => {
            setJumpOpen(false)
            const picked = accounts.find((a) => a.id === id)
            if (picked?.archivedAt) setState((prev) => ({ ...prev, filter: 'arch', query: '' }))
            select(id)
          }}
          onClose={() => setJumpOpen(false)}
        />
      )}
    </section>
  )
}
