import { Outlet } from 'react-router-dom'
import s from './AppLayout.module.css'
import { TopBar } from './TopBar'
import { Sidebar } from './Sidebar'

/** Каркас приложения: топбар на всю ширину, слева навигация, справа экран. */
export function AppLayout() {
  return (
    <div className={s.app}>
      <TopBar />
      <Sidebar />
      <main className={s.main} data-scroll-root>
        <Outlet />
      </main>
    </div>
  )
}
