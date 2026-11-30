import type { FunnelStep, Metrics } from '@/types'
import { incoming, keysWritten } from '@/lib/metrics'

const pct = (value: number, base: number): string =>
  base > 0 ? `${Math.round((value / base) * 100)}%` : '—'

/**
 * «Путь по шагам» из тех же метрик, что и плитки: отдельного блока в ответе
 * нет намеренно, иначе шаги могли бы разойтись с цифрами наверху.
 *
 * База — все входящие, а не только «написали ключ»: бот отвечает и на
 * сообщения без ключа, поэтому от базы по ключам «сообщение в директ»
 * давало бы больше 100%.
 *
 * Переходы по ссылке не считаются: их Instagram не отдаёт.
 */
export function buildFunnel(m: Metrics): { steps: FunnelStep[]; base: number } {
  const base = incoming(m)
  const keys = keysWritten(m)

  const steps: FunnelStep[] = [
    { label: 'Всего входящих', value: base, note: '100%' },
    { label: 'Из них с ключом', value: keys, note: pct(keys, base) },
    {
      label: 'Ответ под комментом',
      value: m.commentReplies,
      note: `из ${m.keysComment}`,
    },
    { label: 'Сообщение в директ', value: m.repliesSent, note: pct(m.repliesSent, base) },
    { label: '↳ не доставлено', value: m.failed, note: pct(m.failed, base), loss: true },
    { label: 'Ответили боту', value: m.answered, note: pct(m.answered, m.repliesSent) },
    { label: 'Получили ссылку', value: m.linksSent, note: pct(m.linksSent, m.answered) },
  ]

  return { steps, base }
}
