import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { Boot } from '@/components/layout/Boot'

/** Пускает дальше только с живой сессией, иначе — на вход. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') return <Boot />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

/** Обратный гвард: со страницы входа авторизованного уводим в приложение. */
export function RequireAnonymous() {
  const { status } = useAuth()

  if (status === 'checking') return <Boot />
  if (status === 'authorized') return <Navigate to="/" replace />
  return <Outlet />
}
