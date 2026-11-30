import { useState } from 'react'
import s from './AddKeywordDialog.module.css'
import { cx } from '@/lib/cx'
import { Button, Hint, Input, Loading, Modal, Segmented, Spinner } from '@/components/ui'
import { TriggerChips } from './TriggerChips'
import { MATCH_OPTIONS } from './matchModes'
import { api, errorText } from '@/api'
import { useRequest } from '@/lib/useRequest'
import type { Keyword, KeywordMatch } from '@/types'

type Mode = 'new' | 'copy'

export interface AddKeywordDialogProps {
  accountId: string
  onClose: () => void
  onCreated: (keyword: Keyword) => void
}

/** Новый ключ: пустой или копия ключа с другого аккаунта. */
export function AddKeywordDialog({ accountId, onClose, onCreated }: AddKeywordDialogProps) {
  const [mode, setMode] = useState<Mode>('new')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [triggers, setTriggers] = useState<string[]>([])
  const [matchMode, setMatchMode] = useState<KeywordMatch>('contains')

  const [query, setQuery] = useState('')
  const [sourceId, setSourceId] = useState<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const templates = useRequest(() => api.funnel.templates(accountId, query), [accountId, query])

  const cleanName = name.trim()
  // Если слов не добавили, триггером становится само название ключа.
  const words = triggers.length > 0 ? triggers : cleanName ? [cleanName] : []
  const canSubmit =
    !pending && (mode === 'new' ? cleanName.length > 0 && words.length > 0 : sourceId !== null)

  async function submit() {
    if (!canSubmit) return

    setPending(true)
    setError(null)
    try {
      const keyword =
        mode === 'new'
          ? await api.funnel.createKeyword(accountId, {
              name: cleanName,
              description: description.trim() || undefined,
              triggers: words,
              matchMode,
            })
          : await api.funnel.copyKeyword(accountId, sourceId!)
      onCreated(keyword)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal
      title="Новый ключ"
      onClose={onClose}
      footer={
        <>
          <div className="spacer" />
          <Button onClick={onClose} disabled={pending}>
            Отмена
          </Button>
          <Button variant="primary" disabled={!canSubmit} onClick={() => void submit()}>
            {pending ? <Spinner /> : null}
            {pending ? 'Добавляем…' : mode === 'new' ? 'Создать' : 'Скопировать'}
          </Button>
        </>
      }
    >
      <div className={s.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'new'}
          className={cx(mode === 'new' && s.on)}
          onClick={() => setMode('new')}
        >
          С нуля
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'copy'}
          className={cx(mode === 'copy' && s.on)}
          onClick={() => setMode('copy')}
        >
          Скопировать существующий
        </button>
      </div>

      <div className={s.form}>
        {mode === 'new' ? (
          <>
            <Input
              label="Название"
              value={name}
              placeholder="KNEES"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={pending}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              label="Продукт"
              value={description}
              placeholder="необязательно: гайд «Колени без таблеток»"
              disabled={pending}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className={s.field}>
              <span className={s.label}>
                Слова
                <Hint text="Слова, на которые ключ срабатывает. Если ничего не добавить, сработает само название ключа." />
              </span>
              <TriggerChips values={words} disabled={pending} onChange={setTriggers} />
            </div>

            <div className={s.field}>
              <span className={s.label}>Совпадение</span>
              <Segmented
                options={MATCH_OPTIONS}
                value={matchMode}
                onChange={setMatchMode}
                aria-label="Режим совпадения"
              />
            </div>
          </>
        ) : (
          <>
            <Input
              label="Поиск по ключам"
              value={query}
              placeholder="KNEES или @wanda.after60"
              disabled={pending}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className={s.results}>
              {templates.loading && <Loading text="ищем ключи…" />}

              {!templates.loading && (templates.data ?? []).length === 0 && (
                <div className={s.empty}>Ничего не нашлось.</div>
              )}

              {(templates.data ?? []).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={cx(s.result, sourceId === t.id && s.on)}
                  onClick={() => setSourceId(t.id)}
                >
                  <span className={s.rtop}>
                    <span className={s.rname}>{t.name}</span>
                    <span>{t.description ?? ''}</span>
                    <span className={s.rowner}>{t.accountHandle}</span>
                  </span>
                  <span className={s.rwords}>{t.triggers.join(' · ')}</span>
                </button>
              ))}
            </div>

            <div className={s.hint}>
              Копия заводится отдельным ключом: правки в ней не трогают исходный.
            </div>
          </>
        )}

        {error && (
          <div className={s.alert} role="alert">
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}
