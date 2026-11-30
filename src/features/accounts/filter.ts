import type { Account } from '@/types'

export type ListFilter = 'all' | 'bad' | 'arch'
export type ListSort = 'handle' | 'id' | 'keys'

export const isArchived = (a: Account): boolean => a.archivedAt !== null
/** Проблема подключения: протухший токен или ошибка. Архив сюда не входит. */
export const isProblem = (a: Account): boolean => !isArchived(a) && a.status !== 'ok'

const norm = (s: string): string => s.trim().toLowerCase().replace(/^@/, '')

export const matches = (a: Account, query: string): boolean => {
  const q = norm(query)
  if (!q) return true
  return a.id.toLowerCase().includes(q) || a.handle.toLowerCase().includes(q)
}

/** Точное совпадение по ID важнее, чем вхождение в ник. */
export function rank(a: Account, query: string): number {
  const q = norm(query)
  const id = a.id.toLowerCase()
  if (id === q) return 0
  if (id.startsWith(q)) return 1
  if (id.includes(q)) return 2
  return 3
}

const byHandle = (a: Account, b: Account) =>
  a.handle.localeCompare(b.handle, 'en', { numeric: true })
const byId = (a: Account, b: Account) => a.id.localeCompare(b.id, 'en', { numeric: true })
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

  const compare = sort === 'keys' ? byKeys : sort === 'id' ? byId : byHandle
  return [...list].sort(compare)
}

/** Подсветка найденного куска в ID и нике. */
export function highlight(text: string, query: string): [string, string, string] {
  const q = norm(query)
  const i = q ? text.toLowerCase().indexOf(q) : -1
  if (i < 0) return [text, '', '']
  return [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)]
}
