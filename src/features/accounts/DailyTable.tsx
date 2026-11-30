import s from './DailyTable.module.css'
import { cx } from '@/lib/cx'
import { Table } from '@/components/ui'
import { Delta } from '@/features/dashboard/Delta'
import { fmt, weekday } from '@/lib/format'
import { incoming, sumMetrics } from '@/lib/metrics'
import type { DailyRow } from '@/types'

function shortDate(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** «По дням»: свежий день сверху, стрелка сравнивает с предыдущим днём. */
export function DailyTable({ rows }: { rows: DailyRow[] }) {
  const total = sumMetrics(rows.map((r) => r.metrics))

  return (
    <div className={s.wrap}>
      <Table>
        <thead>
          <tr>
            <th>День</th>
            <th className="r">Ключи в комментах</th>
            <th className="r">Ключи в директ</th>
            <th className="r">Без ключа</th>
            <th className="r">Всего входящих</th>
            <th className="r">Ответов</th>
            <th className="r">Ответили</th>
            <th className="r">Не доставлено</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const m = r.metrics
            const p = r.previous
            const empty = incoming(m) === 0
            return (
              <tr key={r.date} className={cx(empty && s.dead)}>
                <td className={s.day}>
                  {shortDate(r.date)}
                  <span>{i === 0 ? 'сегодня' : weekday(r.date)}</span>
                </td>
                <td className="r">
                  {m.keysComment}
                  <Delta current={m.keysComment} previous={p.keysComment} />
                </td>
                <td className="r">
                  {m.keysDirect}
                  <Delta current={m.keysDirect} previous={p.keysDirect} />
                </td>
                <td className="r">
                  {m.noKey}
                  <Delta current={m.noKey} previous={p.noKey} />
                </td>
                <td className="r">
                  <b>{incoming(m)}</b>
                  <Delta current={incoming(m)} previous={incoming(p)} />
                </td>
                <td className="r">
                  {m.repliesSent}
                  <Delta current={m.repliesSent} previous={p.repliesSent} />
                </td>
                <td className="r">
                  {m.answered}
                  <Delta current={m.answered} previous={p.answered} />
                </td>
                <td className="r">
                  {m.failed}
                  <Delta current={m.failed} previous={p.failed} inverse />
                </td>
              </tr>
            )
          })}

          <tr className={s.total}>
            <td>ИТОГО</td>
            <td className="r">{fmt(total.keysComment)}</td>
            <td className="r">{fmt(total.keysDirect)}</td>
            <td className="r">{fmt(total.noKey)}</td>
            <td className="r">{fmt(incoming(total))}</td>
            <td className="r">{fmt(total.repliesSent)}</td>
            <td className="r">{fmt(total.answered)}</td>
            <td className="r">{fmt(total.failed)}</td>
          </tr>
        </tbody>
      </Table>
    </div>
  )
}
