import type { SegmentedOption } from '@/components/ui'
import type { KeywordMatch } from '@/types'

/**
 * Режимы совпадения, доступные в интерфейсе.
 *
 * `fuzzy` («+ опечатки») убран из выбора, но из типа не удалён: бэкенд его
 * принимает, и у ключей, заведённых раньше, он может стоять в базе.
 */
export const MATCH_OPTIONS: Array<SegmentedOption<KeywordMatch>> = [
  { value: 'exact', label: 'точное' },
  { value: 'contains', label: 'содержит' },
]

const LEGACY_LABEL: Partial<Record<KeywordMatch, string>> = {
  fuzzy: '+ опечатки',
}

/**
 * Варианты для ключа: если у него стоит режим, которого больше нет в выборе,
 * показываем его отключённым — иначе переключатель выглядел бы пустым,
 * а реальное поведение ключа пряталось бы от оператора.
 */
export function matchOptionsFor(current: KeywordMatch): Array<SegmentedOption<KeywordMatch>> {
  if (MATCH_OPTIONS.some((o) => o.value === current)) return MATCH_OPTIONS

  return [
    ...MATCH_OPTIONS,
    {
      value: current,
      label: LEGACY_LABEL[current] ?? current,
      disabled: true,
      title: 'Режим больше не предлагается. Выберите другой, вернуть его не получится.',
    },
  ]
}
