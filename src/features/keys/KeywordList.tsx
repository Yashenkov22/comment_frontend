import s from './KeywordList.module.css'
import { cx } from '@/lib/cx'
import { Card, CardHead, Hint, Toggle } from '@/components/ui'
import type { Keyword } from '@/types'

export interface KeywordListProps {
  keywords: Keyword[]
  selectedId: string | null
  onSelect: (id: string) => void
  onToggle: (keyword: Keyword, isActive: boolean) => void
  onAdd: () => void
  /** Идёт запрос — тумблеры блокируются, чтобы не отправить дважды. */
  busyId?: string | null
}

/** Список ключей аккаунта: выбор, включение и добавление. */
export function KeywordList({
  keywords,
  selectedId,
  onSelect,
  onToggle,
  onAdd,
  busyId,
}: KeywordListProps) {
  return (
    <Card className={s.list}>
      <CardHead>
        Ключи аккаунта
        <Hint text="Обычно ключ — это продукт: свой гайд, свой мануал, своя ссылка. Ключ можно скопировать с другого аккаунта и там поправить." />
      </CardHead>

      <div className={s.items}>
        {keywords.length === 0 && <div className={s.empty}>У аккаунта пока нет ключей.</div>}

        {keywords.map((k) => (
          <button
            key={k.id}
            type="button"
            className={cx(s.item, k.id === selectedId && s.on, !k.isActive && s.off)}
            onClick={() => onSelect(k.id)}
          >
            <span className={s.top}>
              <span className={s.name}>{k.name}</span>
              <span
                className={s.toggle}
                // Тумблер внутри кнопки выбора: гасим всплытие,
                // иначе клик по нему ещё и переключал бы ключ.
                onClick={(e) => e.stopPropagation()}
              >
                <Toggle
                  checked={k.isActive}
                  disabled={busyId === k.id}
                  onChange={(value) => onToggle(k, value)}
                  aria-label={`Ключ ${k.name} включён`}
                />
              </span>
            </span>
            {k.description && <div className={s.desc}>{k.description}</div>}
            {k.copiedFromId && <div className={s.copied}>копия другого ключа</div>}
          </button>
        ))}

        <button type="button" className={s.add} onClick={onAdd}>
          + ключ
          <Hint text="Новый ключ: пустой или копия ключа с другого аккаунта." />
        </button>
      </div>
    </Card>
  )
}
