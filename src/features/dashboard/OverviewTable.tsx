import { Fragment } from 'react'
import s from './OverviewTable.module.css'
import { cx } from '@/lib/cx'
import { Badge, GroupDot, Table, TableWrap } from '@/components/ui'
import { Delta } from './Delta'
import { fmt } from '@/lib/format'
import type { MetricsPair, Overview, OverviewAccountRow } from '@/types'

export interface OverviewTableProps {
  overview: Overview
  /** Раскрытые группы. */
  expanded: Set<string>
  onToggleGroup: (groupId: string) => void
  /** «открыть →»: переключить весь обзор на группу. */
  onOpenGroup: (groupId: string) => void
  onOpenAccount: (accountId: string) => void
  /** Идёт обновление: пригашаем таблицу, но данные оставляем. */
  dim?: boolean
}

/** Числовые колонки, одинаковые для групп и аккаунтов. */
function MetricCells({ metrics }: { metrics: MetricsPair }) {
  const { current: c, previous: p } = metrics
  const keys = c.keysComment + c.keysDirect
  const prevKeys = p.keysComment + p.keysDirect

  return (
    <>
      <td className="r">
        <b>{fmt(keys)}</b>
        <Delta current={keys} previous={prevKeys} />
      </td>
      <td className="r">
        {fmt(c.noKey)}
        <Delta current={c.noKey} previous={p.noKey} />
      </td>
      <td className="r">
        <b>{fmt(c.repliesSent)}</b>
        <Delta current={c.repliesSent} previous={p.repliesSent} />
      </td>
      <td className="r">
        {fmt(c.answered)}
        <Delta current={c.answered} previous={p.answered} />
      </td>
      <td className="r">
        {fmt(c.failed)}
        <Delta current={c.failed} previous={p.failed} inverse />
      </td>
    </>
  )
}

export function OverviewTable({
  overview,
  expanded,
  onToggleGroup,
  onOpenGroup,
  onOpenAccount,
  dim,
}: OverviewTableProps) {
  const byGroups = overview.scope === 'groups'

  const accountRow = (a: OverviewAccountRow, child: boolean) => (
    <tr
      key={a.id}
      className={cx(s.accRow, child && s.child, a.archivedAt && s.archived)}
      onClick={() => onOpenAccount(a.id)}
    >
      <td>
        <span className={s.handle}>{a.handle}</span>
        {a.archivedAt && <Badge style={{ marginLeft: 8 }}>архив</Badge>}
      </td>
      {byGroups && <td />}
      <MetricCells metrics={a.metrics} />
    </tr>
  )

  return (
    <TableWrap className={cx(dim && s.dim)}>
      <Table>
        <thead>
          <tr>
            <th>{byGroups ? 'Группа / аккаунт' : 'Аккаунт'}</th>
            {byGroups && <th className="r">Аккаунтов</th>}
            <th className="r">Ключей</th>
            <th className="r">Без ключа</th>
            <th className="r">Ответов</th>
            <th className="r">Ответили</th>
            <th className="r">Не доставлено</th>
          </tr>
        </thead>
        <tbody>
          {overview.rows.length === 0 && (
            <tr>
              <td colSpan={byGroups ? 7 : 6} className={s.empty}>
                Нет аккаунтов в этом срезе.
              </td>
            </tr>
          )}

          {overview.rows.map((row) => {
            if (row.kind === 'account') return accountRow(row, false)

            const isOpen = expanded.has(row.id)
            return (
              <Fragment key={row.id}>
                <tr
                  className={cx(s.groupRow, isOpen && s.open)}
                  onClick={() => onToggleGroup(row.id)}
                >
                  <td>
                    <span className={s.name}>
                      <span className={s.caret} aria-hidden>
                        ▸
                      </span>
                      <GroupDot color={row.color} />
                      <b>{row.name}</b>
                      <button
                        type="button"
                        className={s.go}
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenGroup(row.id)
                        }}
                      >
                        открыть →
                      </button>
                    </span>
                  </td>
                  <td className="r">{row.accountsCount}</td>
                  <MetricCells metrics={row.metrics} />
                </tr>
                {isOpen && row.accounts.map((a) => accountRow(a, true))}
              </Fragment>
            )
          })}
        </tbody>
      </Table>
    </TableWrap>
  )
}
