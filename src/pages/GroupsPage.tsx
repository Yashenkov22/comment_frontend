import { useCallback, useState } from 'react'
import s from './GroupsPage.module.css'
import { cx } from '@/lib/cx'
import { PageHead } from '@/components/layout/PageHead'
import {
  Button,
  Card,
  CardBody,
  CardHead,
  GroupDot,
  Loading,
  Table,
  TableWrap,
} from '@/components/ui'
import { GroupEditor } from '@/features/groups/GroupEditor'
import { NewGroupDialog } from '@/features/groups/NewGroupDialog'
import { useAppMeta } from '@/app/useAppMeta'
import { useRequest } from '@/lib/useRequest'
import { api, errorText } from '@/api'
import { fmt } from '@/lib/format'

const HEAD_HINT =
  'Группа — набор аккаунтов одной тематики. Аккаунт состоит ровно в одной группе ' +
  'или «без группы». По группе считаются обзор и фильтр списка аккаунтов.'

export default function GroupsPage() {
  // Сводка с архивом и проблемами живёт только здесь, в общем справочнике её нет.
  const { data, loading, error, reload } = useRequest(() => api.groups.list(), [])
  const { accounts, reload: reloadMeta } = useAppMeta()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const groups = data ?? []
  const selected = groups.find((g) => g.id === selectedId) ?? groups[0] ?? null

  /** Любая правка меняет и сводку, и состав аккаунтов — перечитываем оба. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setBusy(true)
      setActionError(null)
      try {
        await action()
        reload()
        reloadMeta()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusy(false)
      }
    },
    [reload, reloadMeta],
  )

  return (
    <section>
      <PageHead title="Группы" hint={HEAD_HINT}>
        <Button variant="primary" onClick={() => setAddOpen(true)}>
          + Группа
        </Button>
      </PageHead>

      {error && (
        <div className={s.alert} role="alert">
          {error}
          <div className="spacer" />
          <Button onClick={reload}>Повторить</Button>
        </div>
      )}

      <div className={s.layout}>
        <Card>
          <CardBody>
            {loading ? (
              <Loading text="загружаем группы…" />
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <th>Группа</th>
                      <th className="r">Аккаунтов</th>
                      <th className="r">Архив</th>
                      <th className="r">Проблемы</th>
                      <th className="r">Ключей 7д</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.length === 0 && (
                      <tr>
                        <td colSpan={5} className={s.empty}>
                          Групп пока нет. Создайте первую кнопкой «+ Группа».
                        </td>
                      </tr>
                    )}

                    {groups.map((g) => (
                      <tr
                        key={g.id}
                        className={cx(s.row, g.id === selected?.id && s.on)}
                        onClick={() => setSelectedId(g.id)}
                      >
                        <td>
                          <span className={s.name}>
                            <GroupDot color={g.color} />
                            <b>{g.name}</b>
                          </span>
                        </td>
                        <td className="r">
                          <b>{fmt(g.accountsCount)}</b>
                        </td>
                        <td className="r">
                          {g.archivedCount || <span className={s.none}>—</span>}
                        </td>
                        <td className="r">
                          {g.problemsCount || <span className={s.none}>—</span>}
                        </td>
                        <td className="r">
                          <b>{fmt(g.keys7d)}</b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            )}
          </CardBody>
        </Card>

        {selected ? (
          <GroupEditor
            group={selected}
            accounts={accounts}
            busy={busy}
            error={actionError}
            onRename={(name) => void run(() => api.groups.update(selected.id, { name }))}
            onRecolor={(color) => void run(() => api.groups.update(selected.id, { color }))}
            onAdd={(ids) => void run(() => api.groups.addAccounts(selected.id, ids))}
            onRemoveAccount={(id) =>
              void run(() => api.groups.removeAccount(selected.id, id))
            }
            onDelete={() =>
              void run(async () => {
                await api.groups.remove(selected.id)
                setSelectedId(null)
              })
            }
          />
        ) : (
          <Card>
            <CardHead>Группа не выбрана</CardHead>
            <CardBody>
              <div className={s.hintCard}>
                Выберите группу в таблице слева, чтобы поменять название, цвет
                и состав.
              </div>
            </CardBody>
          </Card>
        )}
      </div>

      {addOpen && (
        <NewGroupDialog
          onClose={() => setAddOpen(false)}
          onCreated={(group) => {
            setAddOpen(false)
            setSelectedId(group.id)
            reload()
            reloadMeta()
          }}
        />
      )}
    </section>
  )
}
