import type {
  Account,
  AccountDetails,
  AccountStats,
  AccountStatus,
  DailyRow,
  KeyStatsRow,
  PollInterval,
  PollUnit,
} from '@/types'
import { groupKey, toMetrics } from './overview'
import type { ApiMetrics } from './overview'

/* ========================================================================
 * GET /api/accounts и GET /api/accounts/{id}/stats.
 * ===================================================================== */

export interface ApiAccountListItem {
  id: number
  username: string
  view_name?: string | null
  photo_url?: string | null
  group_id?: number | null
  /** ok | warning | error. */
  status: string
  archived_at?: string | null
  bot_active: boolean
  keys_7d: number
}

export interface ApiStatsKey {
  keyword_id?: number | null
  name?: string | null
  description?: string | null
  link?: string | null
  is_active?: boolean | null
  current: ApiMetrics
  previous: ApiMetrics
}

export interface ApiStatsDay {
  date: string
  metrics: ApiMetrics
  previous: ApiMetrics
}

export interface ApiAccountStats {
  period: { date_from: string; date_to: string; prev_from: string; prev_to: string; tz: string }
  totals: { current: ApiMetrics; previous: ApiMetrics }
  keys: ApiStatsKey[]
  daily: ApiStatsDay[]
}

const STATUSES: AccountStatus[] = ['ok', 'warning', 'error', 'disable']

/** Неизвестный статус не должен ронять список — считаем его рабочим. */
function toStatus(value: string): AccountStatus {
  return STATUSES.includes(value as AccountStatus) ? (value as AccountStatus) : 'ok'
}

export function toAccount(a: ApiAccountListItem): Account {
  return {
    id: String(a.id),
    handle: a.username.startsWith('@') ? a.username : `@${a.username}`,
    viewName: a.view_name ?? null,
    photoUrl: a.photo_url ?? null,
    groupId: groupKey(a.group_id ?? null),
    status: toStatus(a.status),
    archivedAt: a.archived_at ?? null,
    botActive: a.bot_active,
    keys7d: a.keys_7d ?? 0,
  }
}

export function toAccountStats(dto: ApiAccountStats): AccountStats {
  const keys: KeyStatsRow[] = (dto.keys ?? []).map((k) => ({
    keywordId: k.keyword_id ?? null,
    name: k.name ?? null,
    description: k.description ?? null,
    link: k.link ?? null,
    isActive: k.is_active ?? true,
    current: toMetrics(k.current),
    previous: toMetrics(k.previous),
  }))

  const daily: DailyRow[] = (dto.daily ?? []).map((d) => ({
    date: d.date,
    metrics: toMetrics(d.metrics),
    previous: toMetrics(d.previous),
  }))

  return {
    totals: {
      current: toMetrics(dto.totals?.current),
      previous: toMetrics(dto.totals?.previous),
    },
    keys,
    daily,
  }
}

/** Ответ GET /api/accounts/{id}: строка списка плюс поля «Подключения». */
export interface ApiPoll {
  every: number
  unit: string
}

export interface ApiAccountDetails extends ApiAccountListItem {
  is_active: boolean
  /** У старых и залитых вручную аккаунтов даты нет. */
  created_at?: string | null
  folder_id?: string | null
  profile_id?: string | null
  threads_poll?: ApiPoll | null
  comments_poll?: ApiPoll | null
  threads_polled_at?: string | null
  comments_polled_at?: string | null
}

const POLL_UNITS: PollUnit[] = ['minutes', 'hours', 'days']

/**
 * Дефолты те же, что в базе: чаты — 10 минут, комментарии — 15.
 * Нужны не для красоты: поле может не доехать со старой версии бэкенда,
 * и форма не должна из-за этого падать на чтении undefined.
 */
export const DEFAULT_THREADS_POLL: PollInterval = { every: 10, unit: 'minutes' }
export const DEFAULT_COMMENTS_POLL: PollInterval = { every: 15, unit: 'minutes' }

function toPoll(dto: ApiPoll | null | undefined, fallback: PollInterval): PollInterval {
  if (!dto) return fallback
  const unit = POLL_UNITS.includes(dto.unit as PollUnit) ? (dto.unit as PollUnit) : fallback.unit
  // Нецелое или нулевое значение сломало бы и поле ввода, и расчёт следующего запуска.
  const every = Number.isFinite(dto.every) ? Math.max(1, Math.round(dto.every)) : fallback.every
  return { every, unit }
}

export function toAccountDetails(a: ApiAccountDetails): AccountDetails {
  return {
    ...toAccount(a),
    isActive: a.is_active,
    createdAt: a.created_at ?? null,
    folderId: a.folder_id ?? null,
    profileId: a.profile_id ?? null,
    threadsPoll: toPoll(a.threads_poll, DEFAULT_THREADS_POLL),
    commentsPoll: toPoll(a.comments_poll, DEFAULT_COMMENTS_POLL),
    threadsPolledAt: a.threads_polled_at ?? null,
    commentsPolledAt: a.comments_polled_at ?? null,
  }
}
