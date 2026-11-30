import { useLocation } from 'react-router-dom'
import s from './TopBar.module.css'
import { Button, StatusDot } from '@/components/ui'
import { useAuth } from '@/auth/useAuth'
import { SOURCE_LABEL, USE_MOCK } from '@/api'
import { ROUTE_TITLES } from './nav'

export function TopBar() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  const crumb = ROUTE_TITLES[pathname] ?? 'Раздел'

  return (
    <header className={s.top}>
      <div className={s.logo}>
        ADMIN<b>·ab</b>
      </div>
      <div className={s.crumb}>{crumb}</div>
      <div className="spacer" />

      <div
        className={s.conn}
        title={
          USE_MOCK
            ? 'Работа на моковых данных'
            : 'Вход и «Обзор» — реальный API, остальные разделы на моке'
        }
      >
        <StatusDot tone={USE_MOCK ? 'warning' : 'ok'} glow />
        {SOURCE_LABEL}
      </div>

      {user && (
        <div className={s.user}>
          <b>{user.login}</b>
        </div>
      )}

      <Button onClick={() => void logout()}>↪ Logout</Button>
    </header>
  )
}
