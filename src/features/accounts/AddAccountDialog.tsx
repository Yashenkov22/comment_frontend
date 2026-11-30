import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import s from './AddAccountDialog.module.css'
import { Button, Input, Modal, Select, Spinner } from '@/components/ui'
import { api, ApiError, errorText } from '@/api'
import { useRequest } from '@/lib/useRequest'
import type { Account, GroupOption, VisionProfile } from '@/types'

export interface AddAccountDialogProps {
  groups: GroupOption[]
  onClose: () => void
  onCreated: (account: Account) => void
}

/** Профиль уже занят другим аккаунтом или не выбран. */
const isPickable = (p: VisionProfile) => !p.isTaken

function profileLabel(p: VisionProfile): string {
  const parts = [p.name]
  if (p.status) parts.push(p.status)
  if (p.isTaken) parts.push(p.takenBy ? `занят @${p.takenBy}` : 'занят')
  return parts.join(' · ')
}

/**
 * Подключение аккаунта: логин, группа и профиль браузера Vision,
 * через который аккаунт заходит в Instagram.
 */
export function AddAccountDialog({ groups, onClose, onCreated }: AddAccountDialogProps) {
  const [username, setUsername] = useState('')
  const [viewName, setViewName] = useState('')
  const [groupId, setGroupId] = useState('')
  const [folderId, setFolderId] = useState('')
  const [profileId, setProfileId] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const folders = useRequest(() => api.vision.folders(), [])
  const profiles = useRequest(
    () => (folderId ? api.vision.profiles(folderId) : Promise.resolve([])),
    [folderId],
  )

  // Профиль привязан к папке: сменили папку — прежний выбор недействителен.
  useEffect(() => setProfileId(''), [folderId])

  const free = (profiles.data ?? []).filter(isPickable)
  const cleanUsername = username.trim().replace(/^@/, '')
  const canSubmit =
    cleanUsername.length > 0 && groupId !== '' && folderId !== '' && profileId !== '' && !pending

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setPending(true)
    setError(null)
    try {
      const account = await api.accounts.create({
        username: cleanUsername,
        groupId,
        folderId,
        profileId,
        viewName,
      })
      onCreated(account)
    } catch (err) {
      setError(errorText(err))
      // 409 — кто-то занял профиль или логин, пока форма была открыта.
      // Перечитываем профили, чтобы человек видел актуальный список.
      if (err instanceof ApiError && err.status === 409) {
        setProfileId('')
        profiles.reload()
      }
    } finally {
      setPending(false)
    }
  }

  const profileNote = !folderId
    ? 'Сначала выберите папку'
    : profiles.loading
      ? 'Загружаем профили…'
      : free.length === 0
        ? 'Свободных профилей в этой папке нет'
        : undefined

  return (
    <Modal
      title="Подключить аккаунт"
      onClose={onClose}
      footer={
        <>
          <span className={s.hint}>Статистика начнёт собираться с момента подключения.</span>
          <div className="spacer" />
          <Button onClick={onClose} disabled={pending}>
            Отмена
          </Button>
          <Button variant="primary" disabled={!canSubmit} onClick={(e) => void submit(e)}>
            {pending ? <Spinner /> : null}
            {pending ? 'Подключаем…' : 'Подключить'}
          </Button>
        </>
      }
    >
      <form className={s.form} onSubmit={submit} noValidate>
        <div className={s.prefix}>
          <Input
            label="Логин в Instagram"
            value={username}
            autoCapitalize="off"
            spellCheck={false}
            placeholder="wanda.after60"
            disabled={pending}
            onChange={(e) => setUsername(e.target.value)}
          />
          <span className={s.at}>@</span>
        </div>

        <Input
          label="Имя в админке"
          value={viewName}
          placeholder="необязательно"
          disabled={pending}
          onChange={(e) => setViewName(e.target.value)}
        />

        <Select
          label="Группа"
          value={groupId}
          disabled={pending}
          onChange={(e) => setGroupId(e.target.value)}
        >
          <option value="">— выберите группу —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>

        <Select
          label="Папка Vision"
          value={folderId}
          disabled={pending || folders.loading}
          error={folders.error ?? undefined}
          note={folders.loading ? 'Загружаем папки…' : undefined}
          onChange={(e) => setFolderId(e.target.value)}
        >
          <option value="">
            {folders.loading ? 'Загружаем…' : '— выберите папку —'}
          </option>
          {(folders.data ?? []).map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>

        <Select
          label="Профиль браузера"
          value={profileId}
          disabled={pending || !folderId || profiles.loading}
          error={profiles.error ?? undefined}
          note={profileNote}
          onChange={(e) => setProfileId(e.target.value)}
        >
          <option value="">— выберите профиль —</option>
          {(profiles.data ?? []).map((p) => (
            <option key={p.id} value={p.id} disabled={p.isTaken}>
              {profileLabel(p)}
            </option>
          ))}
        </Select>

        {error && (
          <div className={s.alert} role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}
