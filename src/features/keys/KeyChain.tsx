import s from './KeyChain.module.css'
import { Badge, Hint, Segmented } from '@/components/ui'
import { Chain, Step, StepLink } from './Step'
import { TriggerChips } from './TriggerChips'
import { Replies } from './Replies'
import { LinkField } from './LinkField'
import { matchOptionsFor } from './matchModes'
import type { Funnel, Keyword, ReplyKind, UpdateKeywordInput } from '@/types'

export interface KeyChainProps {
  funnel: Funnel
  keyword: Keyword
  onPatch: (patch: UpdateKeywordInput) => void
  /** Правки вариантов ответов шагов 2 и 3. */
  onAddReply: (kind: ReplyKind, text: string) => Promise<void>
  onUpdateReply: (kind: ReplyKind, variantId: string, text: string) => Promise<void>
  onDeleteReply: (kind: ReplyKind, variantId: string) => Promise<void>
  saving?: boolean
  error?: string | null
}

/**
 * Цепочка выбранного ключа.
 *
 * Шаг 1 принадлежит ключу, шаги 2 и 3 — воронке аккаунта: варианты ответов
 * в базе лежат на воронке, то есть одни и те же для всех его ключей.
 * Это важно показать, иначе правка выглядела бы как правка одного ключа.
 */
/** Есть ли {link} в текстах, которые уходят по этому ключу. */
const usesLink = (block: { variants: Array<{ text: string }> }) =>
  block.variants.some((v) => v.text.includes('{link}'))

export function KeyChain({
  funnel,
  keyword,
  onPatch,
  onAddReply,
  onUpdateReply,
  onDeleteReply,
  saving,
  error,
}: KeyChainProps) {
  const linkMissing =
    !keyword.link &&
    !funnel.link &&
    (usesLink(funnel.commentReplies) || usesLink(funnel.dmReplies))

  return (
    <div>
      {!funnel.isActive && (
        <div className={s.off}>
          Воронка аккаунта выключена — бот не отвечает ни на один ключ.
        </div>
      )}

      {!keyword.isActive && (
        <div className={s.off}>Ключ выключен — бот на него не реагирует.</div>
      )}

      {linkMissing && (
        <div className={s.off}>
          В ответах есть {'{link}'}, но ссылки нет ни у ключа, ни у воронки —
          такие варианты бот пропустит.
        </div>
      )}

      {error && (
        <div className={s.alert} role="alert">
          {error}
        </div>
      )}

      <Chain>
        <Step
          number={1}
          title="Ключ"
          hint="Ключ ловится и в комментариях, и в директе. Если человек написал ключ сразу в директ, шаг 2 пропускается и воронка начинается с шага 3."
        >
          <div className={s.field}>
            <span className={s.label}>
              Слова
              {saving && <span className={s.saving}>сохраняем…</span>}
            </span>
            <TriggerChips
              values={keyword.triggers}
              disabled={saving}
              onChange={(triggers) => onPatch({ triggers })}
            />
          </div>

          <div className={s.field}>
            <span className={s.label}>
              Ссылка ключа
              <Hint text="Подставляется в {link} в ответах этого ключа. Пусто — берётся ссылка воронки." />
            </span>
            <LinkField
              value={keyword.link}
              placeholder={funnel.link ?? 'https://go.site/knees'}
              disabled={saving}
              note={
                funnel.link
                  ? `Пусто — подставится ссылка воронки: ${funnel.link}`
                  : 'Пусто — подставилась бы ссылка воронки, но у неё её нет.'
              }
              onSave={(link) => onPatch({ link })}
            />
          </div>

          <div className={s.field}>
            <span className={s.label}>
              Совпадение
              <Hint text="«точное» — весь текст целиком равен слову. «содержит» — слово встречается в тексте отдельно: #KNEES!! сработает, kneecap нет." />
            </span>
            <Segmented
              options={matchOptionsFor(keyword.matchMode)}
              value={keyword.matchMode}
              onChange={(matchMode) => onPatch({ matchMode })}
              aria-label="Режим совпадения"
            />
          </div>
        </Step>

        <StepLink label="ключ в комментарии" />

        <Step
          number={2}
          title="Ответ под комментарием"
          note={<Badge>только для комментариев</Badge>}
          hint="Варианты чередуются: сотня одинаковых ответов под постом выглядит как бот."
        >
          <Replies
            kind="comment"
            block={funnel.commentReplies}
            onAdd={(text) => onAddReply('comment', text)}
            onUpdate={(id, text) => onUpdateReply('comment', id, text)}
            onDelete={(id) => onDeleteReply('comment', id)}
            emptyText="Вариантов нет — добавьте хотя бы один, иначе бот отправит заглушку."
            note="Варианты общие для всех ключей аккаунта. Бот выбирает случайно, но три последних не повторяет."
          />
        </Step>

        <StepLink label="пауза · ключ из директа приходит сразу сюда" />

        <Step
          number={3}
          title="Сообщение в директ"
          hint="Ссылку лучше давать после нажатия кнопки: нажатие считается ответом человека и открывает окно переписки."
        >
          <Replies
            kind="dm"
            block={funnel.dmReplies}
            onAdd={(text) => onAddReply('dm', text)}
            onUpdate={(id, text) => onUpdateReply('dm', id, text)}
            onDelete={(id) => onDeleteReply('dm', id)}
            emptyText="Вариантов нет — добавьте хотя бы один, иначе бот отправит заглушку."
            note="Варианты общие для всех ключей аккаунта. Вариант с {link} бот пропускает, если ссылки нет ни у ключа, ни у воронки."
          />
        </Step>
      </Chain>
    </div>
  )
}
