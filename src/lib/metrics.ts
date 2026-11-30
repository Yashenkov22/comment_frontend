import type { Metrics } from '@/types'

export const ZERO_METRICS: Metrics = {
  keysComment: 0,
  keysDirect: 0,
  noKey: 0,
  commentReplies: 0,
  repliesSent: 0,
  answered: 0,
  linksSent: 0,
  failed: 0,
}

/** Ключей написано всего: в комментариях и сразу в директ. */
export const keysWritten = (m: Metrics): number => m.keysComment + m.keysDirect

/** Всего входящих: ключи плюс сообщения без ключа. */
export const incoming = (m: Metrics): number => keysWritten(m) + m.noKey

export function sumMetrics(list: Metrics[]): Metrics {
  return list.reduce<Metrics>(
    (acc, m) => ({
      keysComment: acc.keysComment + m.keysComment,
      keysDirect: acc.keysDirect + m.keysDirect,
      noKey: acc.noKey + m.noKey,
      commentReplies: acc.commentReplies + m.commentReplies,
      repliesSent: acc.repliesSent + m.repliesSent,
      answered: acc.answered + m.answered,
      linksSent: acc.linksSent + m.linksSent,
      failed: acc.failed + m.failed,
    }),
    { ...ZERO_METRICS },
  )
}
