import { request } from './client'
import { ApiError } from './errors'
import { tokenStore } from './token'
import type { Api } from './contract'
import type {
  Account,
  AccountDetails,
  AccountStats,
  Funnel,
  GroupMenu,
  GroupSummary,
  Keyword,
  KeywordTemplate,
  Overview,
  ReplyVariants,
  Session,
  User,
} from '@/types'
import { toUser } from './dto/auth'
import type { ApiMe, ApiTokens } from './dto/auth'
import { toGroupMenu, toOverview } from './dto/overview'
import type { ApiGroupMenu, ApiOverview } from './dto/overview'
import { toAccount, toAccountDetails, toAccountStats } from './dto/accounts'
import type { ApiAccountDetails, ApiAccountListItem, ApiAccountStats } from './dto/accounts'
import { toFolder, toProfile } from './dto/vision'
import type { ApiVisionFolder, ApiVisionProfile } from './dto/vision'
import { toGroupSummary } from './dto/groups'
import type { ApiGroupRow } from './dto/groups'
import { toFunnel, toKeyword, toReplies, toTemplate } from './dto/funnel'
import type { ApiFunnel, ApiKeyword, ApiKeywordTemplate, ApiReplies } from './dto/funnel'
import { browserTimeZone, periodCode } from '@/lib/period'

/**
 * Боевая реализация контракта поверх FastAPI.
 *
 * Подключено:
 *   POST /api/auth/login       { username, password } -> { access_token, refresh_token }
 *   POST /api/auth/refresh     { refresh_token }      -> { access_token, refresh_token }
 *   GET  /api/auth/me                                 -> профиль и features
 *   GET  /api/overview         ?group_id&period&tz&include_archived
 *   GET  /api/overview/groups  ?include_archived
 *
 *   GET  /api/accounts         ?tz
 *   GET  /api/accounts/{id}/stats ?period&date_from&date_to&tz
 *   PATCH /api/accounts/{id}/archive  { archived }
 *   PATCH /api/accounts/{id}/bot      { active }
 *   POST /api/account/create      { username, group_id, folder_id, profile_id, view_name? }
 *   GET   /api/accounts/{id}      -> карточка «Подключения» (см. docs/api-setup.md)
 *   PATCH /api/accounts/{id}      { view_name?, group_id?, folder_id?, profile_id? }
 *   GET  /api/utils/folders
 *   GET  /api/utils/folder_profiles ?folder_id
 *
 *   GET   /api/accounts/{id}/funnel
 *   PATCH /api/accounts/{id}/funnel          { link }
 *   POST /api/accounts/{id}/keywords        { name, description, triggers, match_mode }
 *   POST /api/accounts/{id}/keywords/copy   { source_keyword_id }
 *   PATCH /api/keywords/{id}                { is_active?, triggers?, match_mode?, name?, description? }
 *   GET  /api/keywords/templates ?q&exclude_account_id
 *   POST   /api/accounts/{id}/funnel/replies/{kind}               { text }
 *   PATCH  /api/accounts/{id}/funnel/replies/{kind}/{variant_id}  { text }
 *   DELETE /api/accounts/{id}/funnel/replies/{kind}/{variant_id}
 *
 * Ещё нет на бэкенде — берётся из мока (см. src/api/index.ts):
 *   GET    /api/groups ?tz
 *   POST   /api/groups ?tz                    { name, color }
 *   PATCH  /api/groups/{id}                   { name?, color? }
 *   DELETE /api/groups/{id}
 *   POST   /api/groups/{id}/accounts          { account_ids }
 *   DELETE /api/groups/{id}/accounts/{acc_id}
 *   (см. docs/api-groups.md)
 */

/** Префикс роутера обзора. Если он на бэкенде другой — меняется здесь. */
const OVERVIEW = '/overview'

/** Зона оператора: от неё зависит окно «ключей 7д». */
const tz = () => encodeURIComponent(browserTimeZone())

const repliesPath = (accountId: string, kind: string) =>
  `/accounts/${encodeURIComponent(accountId)}/funnel/replies/${kind}`

export const httpApi: Api = {
  auth: {
    async login({ login, password }) {
      let tokens: ApiTokens
      try {
        tokens = await request<ApiTokens>('/auth/login', {
          method: 'POST',
          body: { username: login, password },
          anonymous: true,
        })
      } catch (e) {
        // Бэкенд в detail пишет, нашёлся пользователь или нет. Наружу это
        // отдавать не надо: по тексту ошибки перебирают существующие логины.
        if (e instanceof ApiError && e.status === 401) {
          throw new ApiError(401, 'Неверный логин или пароль')
        }
        throw e
      }

      if (!tokens?.access_token) {
        throw new ApiError(500, 'Бэкенд не вернул токен доступа')
      }

      // Кладём токен до запроса профиля: /auth/me уже требует авторизации.
      tokenStore.set(tokens.access_token, tokens.refresh_token ?? null)

      const me = await request<ApiMe>('/auth/me')
      const session: Session = { token: tokens.access_token, user: toUser(me) }
      return session
    },

    async me(): Promise<User> {
      return toUser(await request<ApiMe>('/auth/me'))
    },

    async logout() {
      // Отдельной ручки нет: токены живут до истечения, чистим локально.
    },
  },

  groups: {
    async list(): Promise<GroupSummary[]> {
      const dto = await request<ApiGroupRow[]>(`/groups?tz=${tz()}`)
      return (dto ?? []).map(toGroupSummary)
    },

    async create(input): Promise<GroupSummary> {
      return toGroupSummary(
        await request<ApiGroupRow>(`/groups?tz=${tz()}`, { method: 'POST', body: input }),
      )
    },

    async update(groupId, patch): Promise<GroupSummary> {
      // Шлём только изменённое: остального бэкенд не касается.
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name
      if (patch.color !== undefined) body.color = patch.color

      return toGroupSummary(
        await request<ApiGroupRow>(`/groups/${encodeURIComponent(groupId)}?tz=${tz()}`, {
          method: 'PATCH',
          body,
        }),
      )
    },

    remove: (groupId) =>
      request<void>(`/groups/${encodeURIComponent(groupId)}`, { method: 'DELETE' }),

    async addAccounts(groupId, accountIds): Promise<GroupSummary> {
      return toGroupSummary(
        await request<ApiGroupRow>(
          `/groups/${encodeURIComponent(groupId)}/accounts?tz=${tz()}`,
          { method: 'POST', body: { account_ids: accountIds.map(Number) } },
        ),
      )
    },

    async removeAccount(groupId, accountId): Promise<GroupSummary> {
      return toGroupSummary(
        await request<ApiGroupRow>(
          `/groups/${encodeURIComponent(groupId)}/accounts/${encodeURIComponent(accountId)}` +
            `?tz=${tz()}`,
          { method: 'DELETE' },
        ),
      )
    },
  },

  accounts: {
    async list(): Promise<Account[]> {
      const tz = encodeURIComponent(browserTimeZone())
      const dto = await request<ApiAccountListItem[]>(`/accounts?tz=${tz}`)
      return (dto ?? []).map(toAccount)
    },

    async stats({ accountId, period }): Promise<AccountStats> {
      const params = new URLSearchParams({
        period: periodCode(period),
        tz: browserTimeZone(),
      })
      const dto = await request<ApiAccountStats>(
        `/accounts/${encodeURIComponent(accountId)}/stats?${params.toString()}`,
      )
      return toAccountStats(dto)
    },

    async setArchived(accountId, archived): Promise<Account> {
      return toAccount(
        await request<ApiAccountListItem>(
          `/accounts/${encodeURIComponent(accountId)}/archive?tz=${encodeURIComponent(browserTimeZone())}`,
          { method: 'PATCH', body: { archived } },
        ),
      )
    },

    /**
     * Тумблер «бот отвечает» (funnels.is_active). Из интерфейса сейчас не вызывается:
     * тумблер в шапке переведён на accounts.is_active. Ручка оставлена:
     * это другой флаг, и только он отменяет ответы, уже стоящие в очереди.
     */
    async setBot(accountId, active): Promise<Account> {
      return toAccount(
        await request<ApiAccountListItem>(
          `/accounts/${encodeURIComponent(accountId)}/bot?tz=${encodeURIComponent(browserTimeZone())}`,
          { method: 'PATCH', body: { active } },
        ),
      )
    },

    async details(accountId): Promise<AccountDetails> {
      return toAccountDetails(
        await request<ApiAccountDetails>(`/accounts/${encodeURIComponent(accountId)}`),
      )
    },

    async update(accountId, patch): Promise<AccountDetails> {
      // Шлём только изменённое: остальных полей бэкенд не касается.
      const body: Record<string, unknown> = {}
      if (patch.viewName !== undefined) body.view_name = patch.viewName
      if (patch.groupId !== undefined) {
        body.group_id = patch.groupId === 'none' ? null : Number(patch.groupId)
      }
      if (patch.folderId !== undefined) body.folder_id = patch.folderId
      if (patch.profileId !== undefined) body.profile_id = patch.profileId
      if (patch.threadsPoll !== undefined) body.threads_poll = patch.threadsPoll
      if (patch.commentsPoll !== undefined) body.comments_poll = patch.commentsPoll
      if (patch.isActive !== undefined) body.is_active = patch.isActive

      return toAccountDetails(
        await request<ApiAccountDetails>(`/accounts/${encodeURIComponent(accountId)}`, {
          method: 'PATCH',
          body,
        }),
      )
    },

    async create(input): Promise<Account> {
      const created = await request<ApiAccountListItem>('/account/create', {
        method: 'POST',
        body: {
          username: input.username,
          group_id: Number(input.groupId),
          folder_id: input.folderId,
          profile_id: input.profileId,
          // пустое имя не шлём: в базе это NULL, а не пустая строка
          view_name: input.viewName?.trim() || null,
        },
      })
      return toAccount(created)
    },
  },

  funnel: {
    async get(accountId): Promise<Funnel> {
      return toFunnel(
        await request<ApiFunnel>(`/accounts/${encodeURIComponent(accountId)}/funnel`),
      )
    },

    async update(accountId, patch): Promise<Funnel> {
      return toFunnel(
        await request<ApiFunnel>(`/accounts/${encodeURIComponent(accountId)}/funnel`, {
          method: 'PATCH',
          body: { link: patch.link ?? null },
        }),
      )
    },

    async createKeyword(accountId, input): Promise<Keyword> {
      return toKeyword(
        await request<ApiKeyword>(`/accounts/${encodeURIComponent(accountId)}/keywords`, {
          method: 'POST',
          body: {
            name: input.name,
            description: input.description ?? null,
            triggers: input.triggers,
            match_mode: input.matchMode,
          },
        }),
      )
    },

    async copyKeyword(accountId, sourceKeywordId): Promise<Keyword> {
      return toKeyword(
        await request<ApiKeyword>(`/accounts/${encodeURIComponent(accountId)}/keywords/copy`, {
          method: 'POST',
          body: { source_keyword_id: Number(sourceKeywordId) },
        }),
      )
    },

    async updateKeyword(keywordId, patch): Promise<Keyword> {
      // Шлём только то, что изменилось: остальные поля бэкенд не трогает.
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name
      if (patch.description !== undefined) body.description = patch.description
      if (patch.triggers !== undefined) body.triggers = patch.triggers
      if (patch.matchMode !== undefined) body.match_mode = patch.matchMode
      if (patch.isActive !== undefined) body.is_active = patch.isActive
      if (patch.link !== undefined) body.link = patch.link

      return toKeyword(
        await request<ApiKeyword>(`/keywords/${encodeURIComponent(keywordId)}`, {
          method: 'PATCH',
          body,
        }),
      )
    },

    async templates(accountId, query): Promise<KeywordTemplate[]> {
      const params = new URLSearchParams({ q: query, exclude_account_id: accountId })
      const dto = await request<ApiKeywordTemplate[]>(
        `/keywords/templates?${params.toString()}`,
      )
      return (dto ?? []).map(toTemplate)
    },

    async addReply(accountId, kind, text): Promise<ReplyVariants> {
      return toReplies(
        await request<ApiReplies>(repliesPath(accountId, kind), {
          method: 'POST',
          body: { text },
        }),
      )
    },

    async updateReply(accountId, kind, variantId, text): Promise<ReplyVariants> {
      return toReplies(
        await request<ApiReplies>(`${repliesPath(accountId, kind)}/${encodeURIComponent(variantId)}`, {
          method: 'PATCH',
          body: { text },
        }),
      )
    },

    async deleteReply(accountId, kind, variantId): Promise<ReplyVariants> {
      return toReplies(
        await request<ApiReplies>(`${repliesPath(accountId, kind)}/${encodeURIComponent(variantId)}`, {
          method: 'DELETE',
        }),
      )
    },
  },

  vision: {
    async folders() {
      const dto = await request<ApiVisionFolder[]>('/utils/folders')
      return (dto ?? []).map(toFolder)
    },

    async profiles(folderId) {
      const dto = await request<ApiVisionProfile[]>(
        `/utils/folder_profiles?folder_id=${encodeURIComponent(folderId)}`,
      )
      return (dto ?? []).map(toProfile)
    },
  },

  stats: {
    async overview({ groupId, period, includeArchived }): Promise<Overview> {
      const params = new URLSearchParams({
        group_id: groupId,
        period: periodCode(period),
        tz: browserTimeZone(),
        include_archived: String(includeArchived),
      })

      return toOverview(await request<ApiOverview>(`${OVERVIEW}?${params.toString()}`))
    },

    async groupMenu({ includeArchived }): Promise<GroupMenu> {
      const params = new URLSearchParams({ include_archived: String(includeArchived) })

      return toGroupMenu(await request<ApiGroupMenu>(`${OVERVIEW}/groups?${params.toString()}`))
    },
  },
}
