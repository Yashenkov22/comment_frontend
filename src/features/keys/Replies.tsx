import { Fragment, useRef, useState } from 'react'
import s from './Replies.module.css'
import { cx } from '@/lib/cx'
import { Button, Spinner } from '@/components/ui'
import { fmt } from '@/lib/format'
import { TEXT_LIMIT, TOKEN_HINT, TOKENS, validateReply } from './replyText'
import type { ReplyKind, ReplyVariants } from '@/types'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Подсвечиваем подстановки {username} и {link}. */
function Text({ value }: { value: string }) {
  const parts = value.split(/(\{[^}]*\})/g)
  return (
    <span className={s.text}>
      {parts.map((part, i) =>
        /^\{[^}]*\}$/.test(part) ? (
          <span key={i} className={s.token}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  )
}

interface EditorProps {
  kind: ReplyKind
  block: ReplyVariants
  /** id правимого варианта; undefined — добавляем новый. */
  editingId?: string
  initial: string
  /** Был ли у варианта счётчик отправок — предупреждаем, что он сбросится. */
  sent?: number
  busy?: boolean
  onSave: (text: string) => void
  onCancel: () => void
}

function Editor({ kind, block, editingId, initial, sent, busy, onSave, onCancel }: EditorProps) {
  const [text, setText] = useState(initial)
  const area = useRef<HTMLTextAreaElement>(null)

  const limit = TEXT_LIMIT[kind]
  const error = validateReply(text, kind, block, editingId)
  const changed = text.trim() !== initial.trim()
  const resetsCounter = Boolean(editingId) && changed && (sent ?? 0) > 0

  /** Подстановка вставляется в текущую позицию курсора, а не в конец. */
  const insert = (token: string) => {
    const el = area.current
    if (!el) {
      setText(text + token)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = text.slice(0, start) + token + text.slice(end)
    setText(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + token.length, start + token.length)
    })
  }

  return (
    <div className={s.editor}>
      <textarea
        ref={area}
        autoFocus
        className={cx(s.area, error && text.trim() && s.invalid)}
        value={text}
        disabled={busy}
        placeholder="Текст ответа"
        onChange={(e) => setText(e.target.value)}
      />

      <div className={s.tools}>
        {TOKENS.map((token) => (
          <button
            key={token}
            type="button"
            className={s['token-btn']}
            title={TOKEN_HINT[token]}
            disabled={busy}
            onClick={() => insert(token)}
          >
            {token}
          </button>
        ))}
        <span className={cx(s.counter, text.trim().length > limit && s.over)}>
          {text.trim().length} / {limit}
        </span>
      </div>

      {error && text.trim() && <div className={s.error}>{error}</div>}

      {resetsCounter && (
        <div className={s.warn}>
          Текст изменился — счётчик отправок ({fmt(sent ?? 0)}) сбросится.
        </div>
      )}

      <div className={s.actions}>
        <Button
          variant="primary"
          size="sm"
          disabled={busy || Boolean(error) || !changed}
          onClick={() => onSave(text.trim())}
        >
          {busy ? <Spinner /> : null}
          {busy ? 'Сохраняем…' : 'Сохранить'}
        </Button>
        <Button size="sm" disabled={busy} onClick={onCancel}>
          Отмена
        </Button>
      </div>
    </div>
  )
}

export interface RepliesProps {
  kind: ReplyKind
  block: ReplyVariants
  onAdd: (text: string) => Promise<void>
  onUpdate: (variantId: string, text: string) => Promise<void>
  onDelete: (variantId: string) => Promise<void>
  /** Подпись под списком: откуда эти варианты берутся. */
  note?: string
  emptyText: string
  /** Выключает правку: блок есть, но менять его нельзя. */
  readOnly?: boolean
}

/** Варианты ответа шага: показ, правка, добавление и удаление. */
export function Replies({
  kind,
  block,
  onAdd,
  onUpdate,
  onDelete,
  note,
  emptyText,
  readOnly,
}: RepliesProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  /** Удаление в два клика: крестик стоит вплотную к правке, легко промахнуться. */
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Старый формат ответа: у вариантов нет id, править их нечем.
  const editable = !readOnly && block.variants.every((v) => v.id !== '')

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      setEditingId(null)
      setAdding(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {block.variants.length === 0 && !adding && (
        // Звать добавить вариант бессмысленно, если кнопки добавления нет.
        <div className={s.empty}>{readOnly ? 'Вариантов нет.' : emptyText}</div>
      )}

      {block.variants.map((variant, i) =>
        editingId === variant.id ? (
          <Editor
            key={variant.id}
            kind={kind}
            block={block}
            editingId={variant.id}
            initial={variant.text}
            sent={variant.sent}
            busy={busy}
            onSave={(text) => void run(() => onUpdate(variant.id, text))}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <div key={variant.id || `legacy-${i}`} className={s.row}>
            <span className={s.letter}>{LETTERS[i] ?? i + 1}</span>
            <Text value={variant.text} />
            <span className={s.side}>
              {variant.sent > 0 && (
                <span className={s.sent}>
                  <b>{fmt(variant.sent)}</b> отпр.
                </span>
              )}
              {editable && confirmId !== variant.id && (
                <>
                  <button
                    type="button"
                    className={s.iconBtn}
                    title="Изменить текст"
                    disabled={busy}
                    onClick={() => {
                      setAdding(false)
                      setConfirmId(null)
                      setEditingId(variant.id)
                    }}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className={cx(s.iconBtn, s.danger)}
                    title="Удалить вариант"
                    disabled={busy}
                    onClick={() => setConfirmId(variant.id)}
                  >
                    ✕
                  </button>
                </>
              )}

              {editable && confirmId === variant.id && (
                <span className={s.confirm}>
                  удалить?
                  <button
                    type="button"
                    className={cx(s.iconBtn, s.danger)}
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await onDelete(variant.id)
                        setConfirmId(null)
                      })
                    }
                  >
                    да
                  </button>
                  <button
                    type="button"
                    className={s.iconBtn}
                    disabled={busy}
                    onClick={() => setConfirmId(null)}
                  >
                    нет
                  </button>
                </span>
              )}
            </span>
          </div>
        ),
      )}

      {adding && (
        <Editor
          kind={kind}
          block={block}
          initial=""
          busy={busy}
          onSave={(text) => void run(() => onAdd(text))}
          onCancel={() => setAdding(false)}
        />
      )}

      {editable && !adding && (
        <button
          type="button"
          className={s.add}
          disabled={busy || block.variants.length >= 20}
          title={block.variants.length >= 20 ? 'Вариантов не больше 20' : undefined}
          onClick={() => {
            setEditingId(null)
            setAdding(true)
          }}
        >
          + вариант
        </button>
      )}

      {error && (
        <div className={s.alert} role="alert">
          {error}
        </div>
      )}

      {!editable && block.variants.length > 0 && (
        <div className={s.note}>
          Бэкенд отдаёт варианты в старом формате, без идентификаторов — правка
          станет доступна после его обновления.
        </div>
      )}

      {note && <div className={s.note}>{note}</div>}
    </>
  )
}
