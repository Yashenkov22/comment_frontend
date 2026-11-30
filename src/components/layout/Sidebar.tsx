import { Fragment } from 'react'
import { NavLink } from 'react-router-dom'
import s from './Sidebar.module.css'
import { cx } from '@/lib/cx'
import { NAV } from './nav'
import { useAppMeta } from '@/app/useAppMeta'

/** Боковая навигация со счётчиками разделов. */
export function Sidebar() {
  const { counters } = useAppMeta()

  return (
    <aside className={s.side}>
      {NAV.map((section) => (
        <Fragment key={section.title}>
          <h6 className={s.title}>{section.title}</h6>
          {section.items.map((item) => {
            const count = item.counter ? counters[item.counter] : undefined
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                title={item.label}
                className={({ isActive }) => cx(s.nav, isActive && s.on)}
              >
                <span className={s.ico} aria-hidden>
                  {item.icon}
                </span>
                <span className={s.label}>{item.label}</span>
                {count !== undefined && count > 0 && (
                  <span className={cx(s.n, item.counter === 'alerts' && s.alert)}>{count}</span>
                )}
              </NavLink>
            )
          })}
        </Fragment>
      ))}
    </aside>
  )
}
