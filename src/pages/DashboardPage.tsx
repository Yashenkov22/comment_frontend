import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import s from './DashboardPage.module.css'
import { PageHead } from '@/components/layout/PageHead'
import { Button, Card, CardBody, CardHead, Hint, Segmented, Toggle } from '@/components/ui'
import { KpiCard, KpiGrid } from '@/features/dashboard/KpiCard'
import { GroupSelect } from '@/features/dashboard/GroupSelect'
import { OverviewTable } from '@/features/dashboard/OverviewTable'
import { useRequest } from '@/lib/useRequest'
import { scrollMainToTop } from '@/lib/scroll'
import { api } from '@/api'
import { fmt, pct } from '@/lib/format'
import type { PeriodDays } from '@/types'

const PERIODS = [
  { value: 1 as PeriodDays, label: 'Сегодня' },
  { value: 7 as PeriodDays, label: '7 дней' },
  { value: 30 as PeriodDays, label: '30 дней' },
]

const HEAD_HINT =
  'Переключатель группы управляет всем экраном. «Все группы»: карточки по всем аккаунтам, ' +
  'в таблице группы, каждая разворачивается. Одна группа: карточки по ней, в таблице её аккаунты. ' +
  'Стрелки сравнивают с таким же прошлым периодом — отрезком такой же длины прямо перед текущим.'

export default function DashboardPage() {
  const navigate = useNavigate()

  const [groupId, setGroupId] = useState<string | 'all'>('all')
  const [period, setPeriod] = useState<PeriodDays>(7)
  const [includeArchived, setIncludeArchived] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const { data, loading, refreshing, error, reload } = useRequest(
    () => api.stats.overview({ groupId, period, includeArchived }),
    [groupId, period, includeArchived],
  )

  /**
   * Меню групп — отдельная ручка: при выбранной группе ответ обзора
   * содержит только её. Счётчики в меню зависят от «+ архив», поэтому
   * запрос повторяется вместе с тумблером.
   */
  const menu = useRequest(
    () => api.stats.groupMenu({ includeArchived }),
    [includeArchived],
  )

  const groups = menu.data?.groups ?? []

  const toggleGroup = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const openGroup = useCallback((id: string) => {
    setGroupId(id)
    scrollMainToTop()
  }, [])

  const currentGroup = groups.find((g) => g.id === groupId)
  const c = data?.totals.current
  const p = data?.totals.previous
  const keys = c ? c.keysComment + c.keysDirect : 0
  const prevKeys = p ? p.keysComment + p.keysDirect : 0
  const incoming = c ? keys + c.noKey : 0

  return (
    <section className={s.screen}>
      <PageHead title="Обзор" hint={HEAD_HINT}>
        <label className={s.arch}>
          <Toggle
            checked={includeArchived}
            onChange={setIncludeArchived}
            label="+ архив"
            aria-label="Учитывать архивные аккаунты"
          />
          <Hint text="Архивные аккаунты не попадают в обзор. Включите, чтобы учесть их в прошлых периодах: до даты архива их статистика сохранена." />
        </label>

        <GroupSelect
          groups={groups}
          value={groupId}
          onChange={setGroupId}
          totalCount={menu.data?.total ?? 0}
        />

        <Segmented options={PERIODS} value={period} onChange={setPeriod} aria-label="Период" />
      </PageHead>

      {error && (
        <div className={s.alert} role="alert">
          {error}
          <div className="spacer" />
          <Button onClick={reload}>Повторить</Button>
        </div>
      )}

      {loading || !data || !c || !p ? (
        !error && (
          <div className={s.skeletonGrid} aria-hidden>
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
          </div>
        )
      ) : (
        <>
          <KpiGrid>
            <KpiCard
              label="Ключей написано"
              hint="Сколько сообщений и комментариев совпало с ключом: в комментариях или сразу в директе."
              value={keys}
              previous={prevKeys}
              period={period}
              sub={`${fmt(c.keysComment)} в комментах · ${fmt(c.keysDirect)} в директ`}
            />
            <KpiCard
              label="Ответов отправлено"
              hint="Сколько сообщений бот отправил в директ: по ключам и по воронке директа."
              value={c.repliesSent}
              previous={p.repliesSent}
              period={period}
              sub={`${pct(c.repliesSent, incoming)} от входящих`}
            />
            <KpiCard
              label="Ответили в директ"
              hint="Сообщения от людей в ответ боту: нажатия кнопок и обычный текст."
              value={c.answered}
              previous={p.answered}
              period={period}
              sub={`${pct(c.answered, c.repliesSent)} от отправленных`}
            />
            <KpiCard
              label="Не доставлено"
              hint="Сообщения, которые не дошли. Причины — в «Журнале»."
              value={c.failed}
              previous={p.failed}
              period={period}
              inverse
              danger
            />
          </KpiGrid>

          <Card className={s.table}>
            <CardHead>
              {data.scope === 'groups'
                ? 'Группы'
                : `Аккаунты группы «${currentGroup?.name ?? ''}»`}
              <Hint
                text={
                  data.scope === 'groups'
                    ? 'Клик по строке разворачивает группу. «открыть» переключает весь обзор на эту группу.'
                    : 'Клик по аккаунту открывает его статистику.'
                }
              />
              <span className={s.countNote}>{fmt(data.accountsCount)} аккаунтов в расчёте</span>
            </CardHead>
            <CardBody>
              <OverviewTable
                overview={data}
                expanded={expanded}
                onToggleGroup={toggleGroup}
                onOpenGroup={openGroup}
                onOpenAccount={(id) => navigate(`/accounts?id=${encodeURIComponent(id)}`)}
                dim={refreshing}
              />
            </CardBody>
          </Card>
        </>
      )}
    </section>
  )
}
