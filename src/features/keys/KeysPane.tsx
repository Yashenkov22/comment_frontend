import { useCallback, useEffect, useState } from 'react'
import s from './KeysPane.module.css'
import { Button, Loading } from '@/components/ui'
import { KeywordList } from './KeywordList'
import { KeyChain } from './KeyChain'
import { AddKeywordDialog } from './AddKeywordDialog'
import { LinkField } from './LinkField'
import { Card, CardBody, CardHead, Hint } from '@/components/ui'
import { applyReplies } from './replyBlocks'
import { useRequest } from '@/lib/useRequest'
import { api, errorText } from '@/api'
import type { Funnel, Keyword, ReplyKind, UpdateKeywordInput } from '@/types'

/** Подвкладка «Ключи»: список ключей аккаунта и цепочка выбранного. */
export function KeysPane({ accountId }: { accountId: string }) {
  const { data, loading, error, reload } = useRequest(() => api.funnel.get(accountId), [accountId])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  /**
   * Локальная копия воронки: ручки вариантов возвращают весь блок,
   * поэтому после правки его можно подставить без перезапроса —
   * редактор не схлопывается и список не моргает.
   */
  const [local, setLocal] = useState<Funnel | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Смена аккаунта — выбор прежнего ключа недействителен.
  useEffect(() => setSelectedId(null), [accountId])

  useEffect(() => setLocal(data ?? null), [data])

  const funnel = local ?? data
  const keywords = funnel?.keywords ?? []
  const selected = keywords.find((k) => k.id === selectedId) ?? keywords[0] ?? null

  /** Ссылка воронки общая, поэтому правится отдельно от ключа. */
  const patchFunnel = useCallback(
    async (link: string | null) => {
      setBusyId('funnel')
      setActionError(null)
      try {
        await api.funnel.update(accountId, { link })
        reload()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusyId(null)
      }
    },
    [accountId, reload],
  )

  const patchKeyword = useCallback(
    async (keyword: Keyword, patch: UpdateKeywordInput) => {
      setBusyId(keyword.id)
      setActionError(null)
      try {
        await api.funnel.updateKeyword(keyword.id, patch)
        reload()
      } catch (e) {
        setActionError(errorText(e))
      } finally {
        setBusyId(null)
      }
    },
    [reload],
  )

  const replyAction = useCallback(
    async (kind: ReplyKind, action: () => Promise<Funnel['commentReplies']>) => {
      const block = await action()
      setLocal((prev) => (prev === null ? prev : applyReplies(prev, kind, block)))
    },
    [],
  )

  if (loading) return <Loading text="загружаем воронку…" />

  if (error || !funnel) {
    return (
      <div className={s.alert} role="alert">
        {error ?? 'Не удалось загрузить воронку'}
        <div className="spacer" />
        <Button onClick={reload}>Повторить</Button>
      </div>
    )
  }

  return (
    <div className={s.pane}>
      <KeywordList
        keywords={keywords}
        selectedId={selected?.id ?? null}
        busyId={busyId}
        onSelect={setSelectedId}
        onToggle={(keyword, isActive) => void patchKeyword(keyword, { isActive })}
        onAdd={() => setAddOpen(true)}
      />

      <div className={s.right}>
        <Card className={s.linkCard}>
          <CardHead>
            Ссылка по умолчанию
            <Hint text="Подставляется в {link}, если у ключа нет своей. Она же используется в «Воронке директа» — там ключа нет, и взять ссылку больше неоткуда." />
          </CardHead>
          <CardBody>
            <LinkField
              value={funnel.link}
              placeholder="https://go.site/guide"
              disabled={busyId === 'funnel'}
              note="Пустое поле — ссылки нет: варианты ответов с {link} бот пропустит."
              onSave={(link) => void patchFunnel(link)}
            />
          </CardBody>
        </Card>

        {selected ? (
        <KeyChain
          funnel={funnel}
          keyword={selected}
          saving={busyId === selected.id}
          error={actionError}
          onPatch={(patch) => void patchKeyword(selected, patch)}
          onAddReply={(kind, text) =>
            replyAction(kind, () => api.funnel.addReply(accountId, kind, text))
          }
          onUpdateReply={(kind, id, text) =>
            replyAction(kind, () => api.funnel.updateReply(accountId, kind, id, text))
          }
          onDeleteReply={(kind, id) =>
            replyAction(kind, () => api.funnel.deleteReply(accountId, kind, id))
          }
        />
        ) : (
          <div className={s.empty}>
            У аккаунта пока нет ключей. Добавьте первый — пустой или копией с другого аккаунта.
          </div>
        )}
      </div>

      {addOpen && (
        <AddKeywordDialog
          accountId={accountId}
          onClose={() => setAddOpen(false)}
          onCreated={(keyword) => {
            setAddOpen(false)
            setSelectedId(keyword.id)
            reload()
          }}
        />
      )}
    </div>
  )
}
