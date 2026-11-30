/** Разделы навигации. Порядок и группировка — как в концепте. */
export interface NavItem {
  to: string
  label: string
  icon: string
  /** Ключ счётчика, который подставляет сайдбар. */
  counter?: 'accounts' | 'groups' | 'alerts'
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const NAV: NavSection[] = [
  {
    title: 'Работа',
    items: [
      { to: '/', label: 'Обзор', icon: '◧' },
      { to: '/accounts', label: 'Аккаунты', icon: '◯', counter: 'accounts' },
      { to: '/groups', label: 'Группы', icon: '▦', counter: 'groups' },
    ],
  },
  {
    title: 'Контроль',
    items: [{ to: '/log', label: 'Журнал', icon: '!', counter: 'alerts' }],
  },
]

/** Заголовок для крошки в топбаре. */
export const ROUTE_TITLES: Record<string, string> = {
  '/': 'Обзор',
  '/accounts': 'Аккаунты',
  '/groups': 'Группы',
  '/log': 'Журнал',
}
