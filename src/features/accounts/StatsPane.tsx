import s from './StatsPane.module.css'
import { cx } from '@/lib/cx'
import { Button, Card, CardBody, CardHead, Hint, Segmented, Table, TableWrap } from '@/components/ui'
import { KpiCard, KpiGrid } from '@/features/dashboard/KpiCard'
import { Delta } from '@/features/dashboard/Delta'
import { Funnel } from './Funnel'
import { buildFunnel } from './buildFunnel'
import { DailyTable } from './DailyTable'
import { useRequest } from '@/lib/useRequest'
import { api } from '@/api'
import { dayMonth, fmt } from '@/lib/format'
import type { Account, PeriodDays } from '@/types'

const PERIODS = [
  { value: 1 as PeriodDays, label: 'Сегодня' },
  { value: 7 as PeriodDays, label: '7 дней' },
  { value: 30 as PeriodDays, label: '30 дней' },
]

export interface StatsPaneProps {
  account: Account
  period: PeriodDays
  onPeriod: (period: PeriodDays) => void
}

/** Подвкладка «Статистика»: плитки, воронка, разбивка по ключам, дни. */
export function StatsPane({ account, period, onPeriod }: StatsPaneProps) {
  const { data, loading, refreshing, error, reload } = useRequest(
    () => api.accounts.stats({ accountId: account.id, period }),
    [account.id, period],
  )

  const archived = account.archivedAt !== null

  return (
    <div className={s.pane}>
      <div className={s.bar}>
        <span className={s.note}>
          {archived && account.archivedAt
            ? `Аккаунт в архиве. После ${dayMonth(account.archivedAt)} данных нет.`
            : ''}
        </span>
        <div className="spacer" />
        <Segmented options={PERIODS} value={period} onChange={onPeriod} aria-label="Период" />
      </div>

      {error && (
        <div className={s.alert} role="alert">
          {error}
          <div className="spacer" />
          <Button onClick={reload}>Повторить</Button>
        </div>
      )}

      {loading || !data ? (
        !error && (
          <KpiGrid wide>
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
          </KpiGrid>
        )
      ) : (
        <div className={cx(refreshing && s.dim)}>
          <KpiGrid wide>
            <KpiCard
              label="Ключей в комментах"
              value={data.totals.current.keysComment}
              previous={data.totals.previous.keysComment}
              period={period}
            />
            <KpiCard
              label="Ключей в директ"
              value={data.totals.current.keysDirect}
              previous={data.totals.previous.keysDirect}
              period={period}
            />
            <KpiCard
              label="Сообщений без ключа"
              hint="Написали в директ без ключевого слова. На них отвечает воронка директа."
              value={data.totals.current.noKey}
              previous={data.totals.previous.noKey}
              period={period}
            />
            <KpiCard
              label="Ответов отправлено"
              value={data.totals.current.repliesSent}
              previous={data.totals.previous.repliesSent}
              period={period}
              sub={
                <>
                  ответили {fmt(data.totals.current.answered)}
                  <Delta
                    current={data.totals.current.answered}
                    previous={data.totals.previous.answered}
                  />
                </>
              }
            />
            <KpiCard
              label="Не доставлено"
              hint="Рост красный: это плохо."
              value={data.totals.current.failed}
              previous={data.totals.previous.failed}
              period={period}
              inverse
              danger
            />
          </KpiGrid>

          <div className={s.two}>
            <Card>
              <CardHead>
                Путь по шагам
                <Hint text="Сколько людей дошли до каждого шага. Переходы по ссылке не считаются: их Instagram не отдаёт." />
              </CardHead>
              <CardBody>
                <Funnel {...buildFunnel(data.totals.current)} />
              </CardBody>
            </Card>

            <Card>
              <CardHead>
                По ключам
                <Hint text="У каждого ключа своя воронка. Ответы и нажатия распределены по ключам пропорционально входящим." />
              </CardHead>
              <CardBody>
                {data.keys.length === 0 ? (
                  <div className={s.empty}>У аккаунта нет ключей.</div>
                ) : (
                  <TableWrap>
                    <Table>
                      <thead>
                        <tr>
                          <th>Ключ</th>
                          <th>Продукт</th>
                          <th className="r">Комменты</th>
                          <th className="r">Директ</th>
                          <th className="r">Ответов</th>
                          <th className="r">Ответили</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.keys.map((k, i) => (
                          <tr key={k.keywordId ?? `deleted-${i}`}>
                            <td className={cx(s.word, !k.isActive && s.off)}>
                              {k.name ?? <span className={s.deleted}>ключ удалён</span>}
                            </td>
                            <td>{k.description ?? k.link ?? '—'}</td>
                            <td className="r">
                              <b>{fmt(k.current.keysComment)}</b>
                              <Delta
                                current={k.current.keysComment}
                                previous={k.previous.keysComment}
                              />
                            </td>
                            <td className="r">
                              {fmt(k.current.keysDirect)}
                              <Delta
                                current={k.current.keysDirect}
                                previous={k.previous.keysDirect}
                              />
                            </td>
                            <td className="r">
                              <b>{fmt(k.current.repliesSent)}</b>
                              <Delta
                                current={k.current.repliesSent}
                                previous={k.previous.repliesSent}
                              />
                            </td>
                            <td className="r">
                              {fmt(k.current.answered)}
                              <Delta current={k.current.answered} previous={k.previous.answered} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                )}
              </CardBody>
            </Card>
          </div>

          <Card className={s.daily}>
            <CardHead>
              По дням
              <Hint text="Свежий день сверху. Стрелка в ячейке — сравнение с предыдущим днём. «Не доставлено» растёт красным: это плохо." />
            </CardHead>
            <CardBody>
              <DailyTable rows={data.daily} />
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  )
}
