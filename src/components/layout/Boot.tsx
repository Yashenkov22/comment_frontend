import s from './Boot.module.css'
import { Spinner } from '@/components/ui'

/** Экран проверки сохранённой сессии при старте. */
export function Boot() {
  return (
    <div className={s.boot} role="status">
      <div className={s.inner}>
        <div className={s.logo}>
          ADMIN<b>·ab</b>
        </div>
        <Spinner size="lg" />
      </div>
    </div>
  )
}
