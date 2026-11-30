import type { ReplyKind, ReplyVariants } from '@/types'

/**
 * Лимиты Instagram на длину ответа: под комментарием длиннее,
 * остальные блоки — это сообщения в директ.
 */
export const TEXT_LIMIT: Record<ReplyKind, number> = {
  comment: 2200,
  dm: 1000,
  greeting: 1000,
  greeting_yes: 1000,
  greeting_no: 1000,
}

/** Единственные подстановки, которые понимает бэкенд. Регистр важен. */
export const TOKENS = ['{username}', '{link}'] as const

export const TOKEN_HINT: Record<string, string> = {
  '{username}': 'ник человека, без @',
  '{link}': 'ссылка ключа, иначе ссылка воронки',
}

/**
 * Те же проверки, что делает бэкенд. Дублируем на фронте, чтобы не гонять
 * заведомо плохой текст по сети и подсвечивать поле сразу.
 */
export function validateReply(
  text: string,
  kind: ReplyKind,
  block: ReplyVariants,
  editingId?: string,
): string | null {
  const value = text.trim()
  if (!value) return 'Текст ответа не может быть пустым'

  const limit = TEXT_LIMIT[kind]
  if (value.length > limit) return `Текст длиннее ${limit} символов`

  const unknown = (value.match(/\{[^}]*\}/g) ?? []).find(
    (m) => !TOKENS.includes(m as (typeof TOKENS)[number]),
  )
  if (unknown) return `Неизвестная подстановка ${unknown}. Можно: {username}, {link}`

  if (!editingId && block.variants.length >= 20) return 'Вариантов не больше 20'

  const clash = block.variants.some(
    (v) => v.id !== editingId && v.text.toLowerCase() === value.toLowerCase(),
  )
  if (clash) return 'Такой вариант ответа уже есть'

  return null
}
