import type { Funnel, Keyword, KeywordMatch, KeywordTemplate, ReplyVariants } from '@/types'

/* ========================================================================
 * Воронка аккаунта и её ключи: GET /api/accounts/{id}/funnel и соседние.
 * ===================================================================== */

export interface ApiReplyVariant {
  id: string
  text: string
  sent?: number
}

export interface ApiReplies {
  /** Новый формат — объекты. Старый — голые строки, пока бэк не обновлён. */
  variants?: Array<ApiReplyVariant | string>
  recent?: string[]
}

export interface ApiKeyword {
  id: number
  name: string
  description?: string | null
  triggers: string[]
  /** В схеме обычная строка, поэтому проверяем значение сами. */
  match_mode: string
  link?: string | null
  is_active: boolean
  copied_from_id?: number | null
}

export interface ApiFunnel {
  id: number
  account_id: number
  is_active: boolean
  link?: string | null
  comment_replies: ApiReplies
  dm_replies: ApiReplies
  /** Блоки «Воронки директа». Могут отсутствовать, пока бэкенд их не отдаёт. */
  greeting_replies?: ApiReplies
  greeting_yes_replies?: ApiReplies
  greeting_no_replies?: ApiReplies
  keywords: ApiKeyword[]
}

export interface ApiKeywordTemplate {
  id: number
  name: string
  description?: string | null
  triggers: string[]
  match_mode: string
  account_id: number
  account_handle: string
}

const MATCH_MODES: KeywordMatch[] = ['exact', 'contains', 'fuzzy']

/** Незнакомый режим не должен ронять экран: ведём себя как «содержит». */
const toMatchMode = (value: string): KeywordMatch =>
  MATCH_MODES.includes(value as KeywordMatch) ? (value as KeywordMatch) : 'contains'

/**
 * Терпим оба формата: пока на бэкенде старый, варианты приходят строками.
 * У таких нет id, и редактор для них выключается — править нечего по id.
 */
const toReplies = (r: ApiReplies | undefined): ReplyVariants => ({
  variants: (r?.variants ?? []).map((v) =>
    typeof v === 'string'
      ? { id: '', text: v, sent: 0 }
      : { id: v.id, text: v.text, sent: v.sent ?? 0 },
  ),
  recent: r?.recent ?? [],
})

export { toReplies }

export function toKeyword(k: ApiKeyword): Keyword {
  return {
    id: String(k.id),
    name: k.name,
    description: k.description ?? null,
    triggers: k.triggers ?? [],
    matchMode: toMatchMode(k.match_mode),
    link: k.link ?? null,
    isActive: k.is_active,
    copiedFromId: k.copied_from_id === null || k.copied_from_id === undefined
      ? null
      : String(k.copied_from_id),
  }
}

export function toFunnel(f: ApiFunnel): Funnel {
  return {
    id: String(f.id),
    accountId: String(f.account_id),
    isActive: f.is_active,
    link: f.link ?? null,
    commentReplies: toReplies(f.comment_replies),
    dmReplies: toReplies(f.dm_replies),
    greetingReplies: toReplies(f.greeting_replies),
    greetingYesReplies: toReplies(f.greeting_yes_replies),
    greetingNoReplies: toReplies(f.greeting_no_replies),
    // Решаем по самому ответу: нет ключа — значит бэкенд ещё не обновлён.
    greetingAvailable: f.greeting_replies !== undefined,
    keywords: (f.keywords ?? []).map(toKeyword),
  }
}

export function toTemplate(t: ApiKeywordTemplate): KeywordTemplate {
  return {
    id: String(t.id),
    name: t.name,
    description: t.description ?? null,
    triggers: t.triggers ?? [],
    matchMode: toMatchMode(t.match_mode),
    accountId: String(t.account_id),
    accountHandle: t.account_handle.startsWith('@')
      ? t.account_handle
      : `@${t.account_handle}`,
  }
}
