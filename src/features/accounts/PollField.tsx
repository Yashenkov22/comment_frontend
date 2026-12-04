import { useEffect, useState } from 'react'
import s from './PollField.module.css'
import { Button, Input, Select, Spinner } from '@/components/ui'
import { dayMonthTime } from '@/lib/format'
import type { PollInterval, PollUnit } from '@/types'
import { POLL_UNITS, UNIT_LABEL, nextRunAt, samePoll, validateEvery } from './poll'

export interface PollFieldProps {
  value: PollInterval
  /** Когда запускался в последний раз. null — ещё ни разу. */
  polledAt: string | null
  /** Сохраняется именно это поле: только у него спиннер. */
  busy?: boolean
  /** Идёт любой другой запрос карточки — править нельзя, но и спиннера здесь нет. */
  disabled?: boolean
  /** Ошибка с бэкенда именно по этому полю. */
  error?: string
  onSave: (next: PollInterval) => void
}

/** Поле периодичности: «каждые N мин/ч/дн» плюс когда был и будет запуск. */
export function PollField({ value, polledAt, busy, disabled, error, onSave }: PollFieldProps) {
  const locked = busy || disabled
  const [every, setEvery] = useState(String(value.every))
  const [unit, setUnit] = useState<PollUnit>(value.unit)

  // Бэкенд нормализует интервал в крупнейшую единицу: отправил 120 минут —
  // вернулось 2 часа. Черновик следует за ответом, иначе форма показывала бы
  // одно, а база хранила другое, и кнопка «Сохранить» оставалась бы активной.
  useEffect(() => {
    setEvery(String(value.every))
    setUnit(value.unit)
  }, [value.every, value.unit])

  const invalid = validateEvery(every)
  const changed = !invalid && !samePoll({ every: Number(every), unit }, value)
  const next = nextRunAt(polledAt, value)
  const overdue = next !== null && next.getTime() <= Date.now()

  return (
    <div>
      <div className={s.line}>
        <span className={s.prefix}>каждые</span>
        {/* Обёртка, а не className: у самого <input> стоит width: 100%,
            и чей размер победит, решал бы порядок подключения CSS-модулей. */}
        <div className={s.num}>
          <Input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={every}
            disabled={locked}
            aria-label="Сколько"
            onChange={(e) => setEvery(e.target.value)}
          />
        </div>
        <div className={s.unit}>
          <Select
            value={unit}
            disabled={locked}
            aria-label="Единица"
            onChange={(e) => setUnit(e.target.value as PollUnit)}
          >
            {POLL_UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABEL[u]}
              </option>
            ))}
          </Select>
        </div>
        <Button
          variant="primary"
          disabled={locked || !changed}
          onClick={() => onSave({ every: Number(every), unit })}
        >
          {busy ? <Spinner /> : 'Сохранить'}
        </Button>
      </div>

      {(invalid ?? error) && <div className={s.err}>{invalid ?? error}</div>}

      <div className={s.note}>
        {!polledAt ? (
          'Ещё не запускался — аккаунт возьмут в ближайший цикл планировщика.'
        ) : (
          <>
            Последний запуск {dayMonthTime(polledAt)}
            {next &&
              (overdue
                ? ' · следующий в ближайший цикл'
                : ` · следующий ≈ ${dayMonthTime(next.toISOString())}`)}
          </>
        )}
      </div>
    </div>
  )
}
