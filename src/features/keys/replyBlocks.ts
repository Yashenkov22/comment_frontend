import type { Funnel, ReplyKind, ReplyVariants } from '@/types'

/** Какое поле воронки стоит за каждым kind. */
const FIELD = {
  comment: 'commentReplies',
  dm: 'dmReplies',
  greeting: 'greetingReplies',
  greeting_yes: 'greetingYesReplies',
  greeting_no: 'greetingNoReplies',
} as const satisfies Record<ReplyKind, keyof Funnel>

/** Подставляет блок, который вернула ручка, не перезапрашивая воронку. */
export function applyReplies(funnel: Funnel, kind: ReplyKind, block: ReplyVariants): Funnel {
  return { ...funnel, [FIELD[kind]]: block }
}
