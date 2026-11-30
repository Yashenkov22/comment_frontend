import type {
  GroupMenu,
  Metrics,
  Overview,
  OverviewAccountRow,
  OverviewGroupRow,
} from '@/types'

/* ========================================================================
 * Ответы GET /api/overview и GET /api/overview/groups как их отдаёт
 * бэкенд (snake_case), и перевод в доменные типы фронта. Всё знание
 * о форме чужого ответа живёт здесь.
 * ===================================================================== */

export interface ApiMetrics {
  keys_comment: number
  keys_dm: number
  no_keyword: number
  /** Бот ответил под комментарием. */
  comment_replies_sent: number
  replies_sent: number
  user_replied: number
  /** Ссылок отправлено. */
  links_sent: number
  not_delivered: number
}

export interface ApiStats {
  current: ApiMetrics
  previous: ApiMetrics
}

/** Фактические границы обоих периодов — считает сервер по period и tz. */
export interface ApiPeriod {
  date_from: string
  /** Не включительно: окно полуоткрытое. */
  date_to: string
  prev_from: string
  prev_to: string
  tz: string
}

export interface ApiAccountRow extends ApiStats {
  id: number
  username: string
  photo_url?: string | null
  status: string
  /** null — аккаунт без группы. */
  group_id?: number | null
  archived_at?: string | null
}

export interface ApiGroupRow extends ApiStats {
  /** null — служебная строка «Без группы». */
  id: number | null
  name: string
  /** Готовый HEX. */
  color: string
  accounts_count: number
  accounts: ApiAccountRow[]
}

export interface ApiOverview {
  period: ApiPeriod
  totals: ApiStats
  /** Режим «Все группы». */
  groups?: ApiGroupRow[] | null
  /** Режим одной группы. */
  accounts?: ApiAccountRow[] | null
}

export interface ApiGroupMenuItem {
  id: number | null
  name: string
  color: string
  accounts_count: number
}

export interface ApiGroupMenu {
  total: number
  groups: ApiGroupMenuItem[]
}

/**
 * Id «Без группы». В ответах бэкенда это null, а в параметре group_id —
 * строка 'none'. Внутри фронта держим одно значение.
 */
export const NO_GROUP = 'none'

export const groupKey = (id: number | null): string =>
  id === null ? NO_GROUP : String(id)

/** Один объект метрик на все экраны: обзор, карточка аккаунта, день, ключ. */
export function toMetrics(m: ApiMetrics | undefined): Metrics {
  return {
    keysComment: m?.keys_comment ?? 0,
    keysDirect: m?.keys_dm ?? 0,
    noKey: m?.no_keyword ?? 0,
    commentReplies: m?.comment_replies_sent ?? 0,
    repliesSent: m?.replies_sent ?? 0,
    answered: m?.user_replied ?? 0,
    linksSent: m?.links_sent ?? 0,
    failed: m?.not_delivered ?? 0,
  }
}

function toAccountRow(a: ApiAccountRow): OverviewAccountRow {
  return {
    kind: 'account',
    id: String(a.id),
    handle: a.username.startsWith('@') ? a.username : `@${a.username}`,
    photoUrl: a.photo_url ?? null,
    status: a.status,
    groupId: groupKey(a.group_id ?? null),
    archivedAt: a.archived_at ?? null,
    metrics: { current: toMetrics(a.current), previous: toMetrics(a.previous) },
  }
}

function toGroupRow(g: ApiGroupRow): OverviewGroupRow {
  return {
    kind: 'group',
    id: groupKey(g.id),
    name: g.name,
    color: g.color,
    accountsCount: g.accounts_count,
    metrics: { current: toMetrics(g.current), previous: toMetrics(g.previous) },
    accounts: (g.accounts ?? []).map(toAccountRow),
  }
}

/**
 * Режим определяем по самому ответу: groups и accounts взаимоисключающие.
 * Общее число аккаунтов бэкенд отдельно не отдаёт — складываем из строк.
 */
export function toOverview(dto: ApiOverview): Overview {
  if (dto.groups) {
    const rows = dto.groups.map(toGroupRow)
    return {
      scope: 'groups',
      totals: { current: toMetrics(dto.totals?.current), previous: toMetrics(dto.totals?.previous) },
      rows,
      accountsCount: rows.reduce((sum, r) => sum + r.accountsCount, 0),
    }
  }

  const rows = (dto.accounts ?? []).map(toAccountRow)
  return {
    scope: 'accounts',
    totals: { current: toMetrics(dto.totals?.current), previous: toMetrics(dto.totals?.previous) },
    rows,
    accountsCount: rows.length,
  }
}

export function toGroupMenu(dto: ApiGroupMenu): GroupMenu {
  return {
    total: dto.total ?? 0,
    groups: (dto.groups ?? []).map((g) => ({
      id: groupKey(g.id),
      name: g.name,
      color: g.color,
      accountsCount: g.accounts_count,
    })),
  }
}
