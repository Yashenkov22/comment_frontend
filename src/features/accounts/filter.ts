import type { Account } from '@/types'

export type ListFilter = 'all' | 'bad' | 'arch'
export type ListSort = 'name' | 'handle' | 'keys'

export const isArchived = (a: Account): boolean => a.archivedAt !== null
/**
 * Проблема подключения: протухший токен или ошибка. Архив сюда не входит,
 * и 'disable' тоже: опрос выключили сознательно, починить здесь нечего.
 * Иначе каждое выключение набивало бы счётчик «Проблем» и обесценило его.
 */
export const isProblem = (a: Account): boolean =>
  !isArchived(a) && a.status !== 'ok' && a.status !== 'disable'

const norm = (s: string): string => s.trim().toLowerCase().replace(/^@/, '')

/**
 * Чем аккаунт называется для поиска и сортировки: view_name, а без него — ник.
 * В строке списка подстановки нет: ник там свою колонку и так занимает, и дублировать
 * его в колонке имени незачем. А вот сортировке подстановка нужна: иначе аккаунты
 * без имени сбились бы в одну неупорядоченную кучу.
 */
export const displayName = (a: Account): string => a.viewName ?? a.handle

/**
 * По каким полям ищем. В списке — имя и ник; ID там не участвует.
 * Быстрый переход (Ctrl+K) передаёт withId: там поиск по ID — главный
 * приём, и одна функция на два места держит правила совпадения в одном месте.
 */
const fields = (a: Account, withId: boolean): string[] =>
  withId ? [a.id, displayName(a), a.handle] : [displayName(a), a.handle]

export const matches = (a: Account, query: string, withId = false): boolean => {
  const q = norm(query)
  if (!q) return true
  return fields(a, withId).some((f) => f.toLowerCase().includes(q))
}

/** Точное совпадение важнее начала строки, а то — важнее вхождения в середине. */
export function rank(a: Account, query: string, withId = false): number {
  const q = norm(query)
  return Math.min(
    ...fields(a, withId).map((f) => {
      const v = f.toLowerCase()
      return v === q ? 0 : v.startsWith(q) ? 1 : v.includes(q) ? 2 : 3
    }),
  )
}

const byName = (a: Account, b: Account) =>
  displayName(a).localeCompare(displayName(b), 'en', { numeric: true })
const byHandle = (a: Account, b: Account) =>
  a.handle.localeCompare(b.handle, 'en', { numeric: true })
const byKeys = (a: Account, b: Account) => (b.keys7d ?? 0) - (a.keys7d ?? 0)

export interface FilterState {
  filter: ListFilter
  groupId: string | 'all'
  sort: ListSort
  query: string
}

/** Один проход фильтрации: он же используется для соседей в степпере. */
export function selectAccounts(accounts: Account[], state: FilterState): Account[] {
  const { filter, groupId, sort, query } = state

  let list = accounts.filter((a) =>
    filter === 'arch' ? isArchived(a) : filter === 'bad' ? isProblem(a) : !isArchived(a),
  )

  if (groupId !== 'all') list = list.filter((a) => a.groupId === groupId)
  if (query.trim()) {
    return list
      .filter((a) => matches(a, query))
      .sort((a, b) => rank(a, query) - rank(b, query) || byHandle(a, b))
  }

  const compare = sort === 'keys' ? byKeys : sort === 'name' ? byName : byHandle
  return [...list].sort(compare)
}

/** Подсветка найденного куска в имени и нике. */
export function highlight(text: string, query: string): [string, string, string] {
  const q = norm(query)
  const i = q ? text.toLowerCase().indexOf(q) : -1
  if (i < 0) return [text, '', '']
  return [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)]
}
