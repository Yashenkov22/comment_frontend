import { useCallback, useEffect, useState } from 'react'
import s from './SetupPane.module.css'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHead,
  GroupDot,
  Hint,
  Input,
  Loading,
  Select,
  Spinner,
} from '@/components/ui'
import { useRequest } from '@/lib/useRequest'
import { api, errorText } from '@/api'
import { dayMonth } from '@/lib/format'
import type { AccountDetails, AccountPatch, GroupOption, PollInterval } from '@/types'
import { PollField } from './PollField'

const NO_GROUP = 'none'

type PollKind = 'threads' | 'comments'

function formatDate(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `${dayMonth(iso)} ${d.getFullYear()}`
}

export interface SetupPaneProps {
  accountId: string
  groups: GroupOption[]
  /**
   * Карточку поменяли снаружи — например тумблером опроса в шапке.
   * Смена значения заставляет перечитать: is_active виден в обоих местах.
   */
  refreshKey?: number
  /** Список аккаунтов изменился — обновить его в приложении. */
  onChanged: () => void
}

/** Подвкладка «Подключение»: кто этот аккаунт и через какой профиль работает. */
export function SetupPane({ accountId, groups, refreshKey, onChanged }: SetupPaneProps) {
  const { data, loading, error, reload } = useRequest(
    () => api.accounts.details(accountId),
    [accountId, refreshKey],
  )

  const [account, setAccount] = useState<AccountDetails | null>(null)
  useEffect(() => setAccount(data ?? null), [data])

  const [viewName, setViewName] = useState('')
  useEffect(() => setViewName(data?.viewName ?? ''), [data])

  const [folderId, setFolderId] = useState('')
  const [profileId, setProfileId] = useState('')
  useEffect(() => {
    setFolderId(data?.folderId ?? '')
    setProfileId(data?.profileId ?? '')
  }, [data])

  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const folders = useRequest(() => api.vision.folders(), [])
  const profiles = useRequest(
    () => (folderId ? api.vision.profiles(folderId) : Promise.resolve([])),
    [folderId],
  )

  const save = useCallback(
    async (patch: AccountPatch) => {
      setBusy(true)
      setActionError(null)
      try {
        setAccount(await api.accounts.update(accountId, patch))
        onChanged()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusy(false)
      }
    },
    [accountId, onChanged],
  )

  /**
   * Периодичность сохраняется отдельно от save(): ошибку нужно показать у того из
   * двух полей, которое её вызвало, а не общей плашкой наверху — иначе непонятно,
   * к чатам она или к комментариям. onChanged() тут не нужен: в строке списка
   * периодичности нет, перезапрашивать весь список незачем.
   */
  const [pollBusy, setPollBusy] = useState<PollKind | null>(null)
  const [pollError, setPollError] = useState<{ kind: PollKind; text: string } | null>(null)

  const savePoll = useCallback(
    async (kind: PollKind, value: PollInterval) => {
      setPollBusy(kind)
      setPollError(null)
      setActionError(null)
      setBusy(true)
      try {
        const patch: AccountPatch =
          kind === 'threads' ? { threadsPoll: value } : { commentsPoll: value }
        setAccount(await api.accounts.update(accountId, patch))
      } catch (e) {
        setPollError({ kind, text: errorText(e) })
      } finally {
        setPollBusy(null)
        setBusy(false)
      }
    },
    [accountId],
  )

  const archive = useCallback(
    async (archived: boolean) => {
      setBusy(true)
      setActionError(null)
      try {
        await api.accounts.setArchived(accountId, archived)
        reload()
        onChanged()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusy(false)
      }
    },
    [accountId, reload, onChanged],
  )

  if (loading) return <Loading text="загружаем карточку…" />

  if (error || !account) {
    return (
      <div className={s.alert} role="alert">
        {error ?? 'Не удалось загрузить карточку'}
        <div className="spacer" />
        <Button onClick={reload}>Повторить</Button>
      </div>
    )
  }

  const group = groups.find((g) => g.id === account.groupId)
  const nameChanged = viewName.trim() !== (account.viewName ?? '')
  const profileChanged =
    folderId !== (account.folderId ?? '') || profileId !== (account.profileId ?? '')

  /** Профиль, занятый этим же аккаунтом, выбрать можно — он и так его. */
  const ownUsername = account.handle.replace(/^@/, '')
  const available = (profiles.data ?? []).filter(
    (p) => !p.isTaken || p.takenBy === ownUsername || p.id === account.profileId,
  )

  return (
    <>
      {actionError && (
        <div className={s.alert} role="alert">
          {actionError}
        </div>
      )}

      <div className={s.pane}>
        <Card>
          <CardHead>Аккаунт</CardHead>
          <CardBody>
            <div className={s.rows}>
              <div className={s.row}>
                <span className={s.label}>Логин</span>
                <span className={s.value}>{account.handle}</span>
              </div>

              <div className={`${s.row} ${s.stacked}`}>
                <span className={s.label}>Имя в админке</span>
                <div className={s.edit}>
                  <Input
                    value={viewName}
                    placeholder="не задано — показываем ник"
                    disabled={busy}
                    onChange={(e) => setViewName(e.target.value)}
                  />
                  <Button
                    variant="primary"
                    disabled={busy || !nameChanged}
                    onClick={() => void save({ viewName: viewName.trim() || null })}
                  >
                    {busy ? <Spinner /> : 'Сохранить'}
                  </Button>
                </div>
              </div>

              <div className={s.row}>
                <span className={s.label}>Создан</span>
                {formatDate(account.createdAt) ? (
                  <span className={s.value}>{formatDate(account.createdAt)}</span>
                ) : (
                  <span className={s.muted}>
                    дата неизвестна
                    <Hint text="Аккаунт завели до того, как дату стали сохранять, или залили вручную." />
                  </span>
                )}
              </div>

              <div className={s.row}>
                <span className={s.label}>
                  Опрос воркерами
                  <Hint text="Ходит ли бэкенд в этот аккаунт по расписанию. Меняется тумблером в шапке карточки, рядом с «В архив»." />
                </span>
                <span>
                  {account.isActive ? (
                    <Badge tone="green">включён</Badge>
                  ) : (
                    <Badge>выключен</Badge>
                  )}
                </span>
              </div>

              <div className={s.row}>
                <span className={s.label}>Группа</span>
                <Select
                  value={account.groupId}
                  disabled={busy}
                  onChange={(e) => void save({ groupId: e.target.value })}
                >
                  <option value={NO_GROUP}>— без группы —</option>
                  {groups
                    .filter((g) => g.id !== NO_GROUP)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </Select>
              </div>

              <div className={s.row}>
                <span className={s.label}>Архив</span>
                <div className={s.actions}>
                  {account.archivedAt ? (
                    <>
                      <Badge>с {dayMonth(account.archivedAt)}</Badge>
                      <Button disabled={busy} onClick={() => void archive(false)}>
                        Вернуть из архива
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className={s.muted}>не в архиве</span>
                      <Button disabled={busy} onClick={() => void archive(true)}>
                        В архив
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {group && (
              <div className={s.hintText}>
                <GroupDot color={group.color} /> Текущая группа: {group.name}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHead>
            Профиль Vision
            <Hint text="Браузерный профиль, через который аккаунт заходит в Instagram. Пара «папка + профиль» занята одним аккаунтом." />
          </CardHead>
          <CardBody>
            <div className={s.rows}>
              <div className={`${s.row} ${s.stacked}`}>
                <span className={s.label}>Папка</span>
                <Select
                  value={folderId}
                  disabled={busy || folders.loading}
                  error={folders.error ?? undefined}
                  onChange={(e) => {
                    setFolderId(e.target.value)
                    // Профиль привязан к папке: прежний выбор недействителен.
                    setProfileId('')
                  }}
                >
                  <option value="">{folders.loading ? 'Загружаем…' : '— не выбрана —'}</option>
                  {(folders.data ?? []).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className={`${s.row} ${s.stacked}`}>
                <span className={s.label}>Профиль</span>
                <Select
                  value={profileId}
                  disabled={busy || !folderId || profiles.loading}
                  error={profiles.error ?? undefined}
                  note={
                    !folderId
                      ? 'Сначала выберите папку'
                      : profiles.loading
                        ? 'Загружаем профили…'
                        : available.length === 0
                          ? 'Свободных профилей в этой папке нет'
                          : undefined
                  }
                  onChange={(e) => setProfileId(e.target.value)}
                >
                  <option value="">— не выбран —</option>
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.status ? ` · ${p.status}` : ''}
                      {p.id === account.profileId ? ' · текущий' : ''}
                    </option>
                  ))}
                </Select>
              </div>

              <div className={s.row}>
                <span className={s.label} />
                <div className={s.actions}>
                  <Button
                    variant="primary"
                    disabled={busy || !profileChanged || !folderId || !profileId}
                    onClick={() => void save({ folderId, profileId })}
                  >
                    {busy ? <Spinner /> : 'Сохранить профиль'}
                  </Button>
                  {profileChanged && (
                    <Button
                      disabled={busy}
                      onClick={() => {
                        setFolderId(account.folderId ?? '')
                        setProfileId(account.profileId ?? '')
                      }}
                    >
                      Отмена
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {(!folderId || !profileId) && (
              <div className={s.warn}>
                В выбранном профиле должен быть выполнен вход в {account.handle}.
                Бэкенд этого не проверяет: если в профиле открыт другой аккаунт
                или входа нет, бот будет работать с тем, что там открыто. Новый
                профиль воркеры подхватят со следующего цикла.
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHead>
            Периодичность опроса
            <Hint text="Как часто бэкенд ходит в этот аккаунт за новыми данными. У каждого аккаунта свои значения. Новый интервал действует сразу." />
          </CardHead>
          <CardBody>
            <div className={s.rows}>
              <div className={`${s.row} ${s.stacked}`}>
                <span className={s.label}>
                  Парсинг чатов
                  <Hint text="Сообщения в директе." />
                </span>
                <PollField
                  value={account.threadsPoll}
                  polledAt={account.threadsPolledAt}
                  busy={pollBusy === 'threads'}
                  disabled={busy}
                  error={pollError?.kind === 'threads' ? pollError.text : undefined}
                  onSave={(next) => void savePoll('threads', next)}
                />
              </div>

              <div className={`${s.row} ${s.stacked}`}>
                <span className={s.label}>
                  Парсинг комментариев
                  <Hint text="Уведомления о новых комментариях под постами." />
                </span>
                <PollField
                  value={account.commentsPoll}
                  polledAt={account.commentsPolledAt}
                  busy={pollBusy === 'comments'}
                  disabled={busy}
                  error={pollError?.kind === 'comments' ? pollError.text : undefined}
                  onSave={(next) => void savePoll('comments', next)}
                />
              </div>
            </div>

            <div className={s.hintText}>
              Частый опрос даёт более быстрые ответы бота, но и больше запросов к Instagram
              с одного аккаунта. Бэкенд хранит интервал длительностью, поэтому 120 мин
              вернутся как 2 ч — это то же самое значение, а не потерянная правка.
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  )
}
