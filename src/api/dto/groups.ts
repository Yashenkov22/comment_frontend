import type { GroupSummary } from '@/types'

/** Строка таблицы «Групп»: GET /api/groups и ответы правок. */
export interface ApiGroupRow {
  id: number
  name: string
  color: string
  accounts_count: number
  archived_count: number
  problems_count: number
  keys_7d: number
}

export function toGroupSummary(g: ApiGroupRow): GroupSummary {
  return {
    id: String(g.id),
    name: g.name,
    color: g.color,
    accountsCount: g.accounts_count ?? 0,
    archivedCount: g.archived_count ?? 0,
    problemsCount: g.problems_count ?? 0,
    keys7d: g.keys_7d ?? 0,
  }
}
