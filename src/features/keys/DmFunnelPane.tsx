import { useCallback, useEffect, useState } from 'react'
import s from './DmFunnelPane.module.css'
import { Badge, Button, Loading } from '@/components/ui'
import { Chain, Step, StepLink } from './Step'
import { Replies } from './Replies'
import { applyReplies } from './replyBlocks'
import { useRequest } from '@/lib/useRequest'
import { api } from '@/api'
import type { Funnel, ReplyKind, ReplyVariants } from '@/types'

/** Ответ-выдача использует {link}, а ключа в этой воронке нет. */
const usesLink = (block: ReplyVariants) => block.variants.some((v) => v.text.includes('{link}'))

/**
 * Подвкладка «Воронка директа»: что отвечает бот, когда человек написал
 * в директ без ключевого слова.
 */
export function DmFunnelPane({ accountId }: { accountId: string }) {
  const { data, loading, error, reload } = useRequest(() => api.funnel.get(accountId), [accountId])

  const [local, setLocal] = useState<Funnel | null>(null)
  useEffect(() => setLocal(data ?? null), [data])

  const funnel = local ?? data

  const replyAction = useCallback(
    async (kind: ReplyKind, action: () => Promise<ReplyVariants>) => {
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

  const readOnly = !funnel.greetingAvailable

  const handlers = (kind: ReplyKind) => ({
    onAdd: (text: string) => replyAction(kind, () => api.funnel.addReply(accountId, kind, text)),
    onUpdate: (id: string, text: string) =>
      replyAction(kind, () => api.funnel.updateReply(accountId, kind, id, text)),
    onDelete: (id: string) =>
      replyAction(kind, () => api.funnel.deleteReply(accountId, kind, id)),
  })

  const linkMissing = !funnel.link && usesLink(funnel.greetingYesReplies)

  return (
    <div className={s.pane}>
      <div className={s.banner}>
        Бот пока не отправляет эти ответы — настройки сохраняются на будущее.
      </div>

      {!funnel.greetingAvailable && (
        <div className={s.warn}>
          Бэкенд ещё не отдаёт блоки приветствия, поэтому правка недоступна.
          Появится вместе с обновлением API.
        </div>
      )}

      {!funnel.isActive && (
        <div className={s.warn}>Воронка аккаунта выключена — бот не отвечает.</div>
      )}

      {linkMissing && (
        <div className={s.warn}>
          У воронки не задана ссылка, а в ответе на «да» есть {'{link}'}. Ключа
          в этой воронке нет, подставлять нечего — такой вариант бот пропустит.
        </div>
      )}

      <Chain>
        <Step
          number={0}
          title="Входящее сообщение"
          hint="Сначала сообщение проверяется на ключи аккаунта. Есть ключ — работает воронка ключа, без шага «ответ под комментарием». Ключа нет — работает эта воронка."
        >
          <div className={s.route}>
            <span className={`${s.chip} ${s.accent}`}>есть ключ</span>
            <span>→ воронка ключа</span>
            <span className={s.gap} />
            <span className={s.chip}>нет ключа</span>
            <span>→ ниже</span>
          </div>
        </Step>

        <StepLink label="пауза перед ответом" />

        <Step
          number={1}
          title="Приветствие с вопросом"
          hint="Бот здоровается и спрашивает, нужен ли материал. Варианты чередуются, три последних не повторяются."
        >
          <Replies
            kind="greeting"
            block={funnel.greetingReplies}
            {...handlers('greeting')}
            readOnly={readOnly}
            emptyText="Вариантов нет — добавьте хотя бы один, иначе бот отправит заглушку."
            note="Кнопок под сообщением нет: через браузер их не отправить, поэтому вопрос задаётся текстом."
          />
        </Step>

        <StepLink label="ответ человека" />
      </Chain>

      <div className={s.branches}>
        <div className={s.branch}>
          <div className={s.bhead}>
            <Badge tone="green">да</Badge>
            <span className={s.words}>слов согласия пока нет в данных</span>
          </div>
          <div className={s.bbody}>
            <Replies
              kind="greeting_yes"
              block={funnel.greetingYesReplies}
              {...handlers('greeting_yes')}
              readOnly={readOnly}
              emptyText="Ответа на «да» нет — человек согласится, а бот промолчит."
            />
          </div>
        </div>

        <div className={s.branch}>
          <div className={s.bhead}>
            <Badge tone="neutral">нет</Badge>
            <span className={s.words}>слов отказа пока нет в данных</span>
          </div>
          <div className={s.bbody}>
            <Replies
              kind="greeting_no"
              block={funnel.greetingNoReplies}
              {...handlers('greeting_no')}
              readOnly={readOnly}
              emptyText="Ответа на «нет» нет — бот промолчит."
            />
          </div>
        </div>
      </div>

      <div className={s.silent}>
        <Badge>что-то другое</Badge>
        Бот молчит. Счётчика «не подошли под воронку» пока нет: такого события
        бэкенд не пишет.
      </div>
    </div>
  )
}
