import { ApiError } from '../errors'
import type { Api } from '../contract'
import type {
  Account,
  AccountDetails,
  GroupInput,
  GroupPatch,
  AccountPatch,
  AccountStats,
  CreateKeywordInput,
  Funnel,
  Keyword,
  KeywordTemplate,
  ReplyKind,
  ReplyVariant,
  ReplyVariants,
  VisionFolder,
  VisionProfile,
  DailyRow,
  KeyStatsRow,
  GroupMenu,
  GroupSummary,
  Metrics,
  Overview,
  OverviewAccountRow,
  OverviewGroupRow,
  PollInterval,
  PollUnit,
  Session,
  User,
} from '@/types'
import {
  addMetrics,
  COMMENT_VARIANTS,
  dayIso,
  DM_VARIANTS,
  GREETING_NO_VARIANTS,
  GREETING_VARIANTS,
  GREETING_YES_VARIANTS,
  matchModeFor,
  store,
  sumDays,
  triggersFor,
  ZERO,
} from './data'

/* ========================================================================
 * Мок бэкенда: те же вычисления, что сделает сервер.
 * Включён, пока VITE_USE_MOCK !== 'false'.
 * ===================================================================== */

/** Единственная пара логин/пароль для демо-входа. */
const DEMO = { login: 'admin', password: 'admin' }

const DEMO_USER: User = {
  id: 'u1',
  login: DEMO.login,
  name: 'Администратор',
  role: 'admin',
  scopes: [],
  features: [],
}

/** Сетевая задержка, чтобы состояния загрузки были видны и отлажены. */
const latency = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms))

const isArchived = (a: Account) => a.archivedAt !== null

function groupById(groupId: string) {
  const group = store.groups.find((g) => g.id === groupId)
  if (!group) throw new ApiError(404, 'Группа не найдена')
  return group
}

function summaryOf(group: { id: string; name: string; color: string }): GroupSummary {
  const accounts = store.accounts.filter((a) => a.groupId === group.id)
  const active = accounts.filter((a) => !isArchived(a))
  const week = active.reduce(
    (sum, a) => {
      const m = sumDays(a.id, 0, 7)
      return sum + m.keysComment + m.keysDirect
    },
    0,
  )

  return {
    ...group,
    accountsCount: active.length,
    archivedCount: accounts.length - active.length,
    problemsCount: accounts.filter(isProblem).length,
    keys7d: week,
  }
}
const isProblem = (a: Account) => !isArchived(a) && a.status !== 'ok'

function accountRow(a: Account, period: number): OverviewAccountRow {
  return {
    kind: 'account',
    id: a.id,
    handle: a.handle,
    photoUrl: null,
    status: a.archivedAt ? 'archived' : 'active',
    groupId: a.groupId,
    archivedAt: a.archivedAt,
    metrics: {
      current: sumDays(a.id, 0, period),
      previous: sumDays(a.id, period, period),
    },
  }
}

function totalOf(accounts: Account[], offset: number, period: number): Metrics {
  return accounts.reduce<Metrics>(
    (acc, a) => addMetrics(acc, sumDays(a.id, offset, period)),
    { ...ZERO },
  )
}

export const mockApi: Api = {
  auth: {
    async login({ login, password }) {
      await latency(420)
      if (login.trim().toLowerCase() !== DEMO.login || password !== DEMO.password) {
        throw new ApiError(401, 'Неверный логин или пароль')
      }
      const session: Session = { token: `mock.${Date.now().toString(36)}`, user: DEMO_USER }
      return session
    },

    async me() {
      await latency(140)
      return DEMO_USER
    },

    async logout() {
      await latency(80)
    },
  },

  groups: {
    async list(): Promise<GroupSummary[]> {
      await latency()
      return store.groups.map(summaryOf)
    },

    async create(input: GroupInput): Promise<GroupSummary> {
      await latency(300)

      const name = input.name.trim()
      if (!name) throw new ApiError(400, 'Название группы не может быть пустым')
      if (store.groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
        throw new ApiError(409, `Группа «${name}» уже есть`)
      }

      const group = { id: `g${Date.now().toString(36)}`, name, color: input.color }
      store.groups.push(group)
      return summaryOf(group)
    },

    async update(groupId, patch: GroupPatch): Promise<GroupSummary> {
      await latency(250)
      const group = groupById(groupId)

      if (patch.name !== undefined) {
        const name = patch.name.trim()
        if (!name) throw new ApiError(400, 'Название группы не может быть пустым')
        if (
          store.groups.some(
            (g) => g.id !== groupId && g.name.toLowerCase() === name.toLowerCase(),
          )
        ) {
          throw new ApiError(409, `Группа «${name}» уже есть`)
        }
        group.name = name
      }
      if (patch.color !== undefined) group.color = patch.color

      return summaryOf(group)
    },

    async remove(groupId): Promise<void> {
      await latency(300)
      const group = groupById(groupId)
      // Аккаунты не удаляются: уходят в «Без группы».
      for (const account of store.accounts) {
        if (account.groupId === groupId) account.groupId = 'none'
      }
      store.groups.splice(store.groups.indexOf(group), 1)
    },

    async addAccounts(groupId, accountIds): Promise<GroupSummary> {
      await latency(350)
      const group = groupById(groupId)

      const ids = new Set(accountIds)
      for (const account of store.accounts) {
        if (ids.has(account.id)) account.groupId = groupId
      }
      return summaryOf(group)
    },

    async removeAccount(groupId, accountId): Promise<GroupSummary> {
      await latency(250)
      const group = groupById(groupId)

      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')
      if (account.groupId === groupId) account.groupId = 'none'

      return summaryOf(group)
    },
  },

  accounts: {
    async list() {
      await latency()
      // keys7d — колонка «КЛЮЧИ 7Д» в списке аккаунтов
      return store.accounts.map<Account>((a) => {
        const week = sumDays(a.id, 0, 7)
        return { ...a, keys7d: week.keysComment + week.keysDirect }
      })
    },

    async details(accountId): Promise<AccountDetails> {
      await latency()
      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')
      const week = sumDays(account.id, 0, 7)
      return detailsOf({ ...account, keys7d: week.keysComment + week.keysDirect })
    },

    async update(accountId, patch: AccountPatch): Promise<AccountDetails> {
      await latency(300)
      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')
      const setup = setupOf(accountId)

      if (patch.viewName !== undefined) account.viewName = patch.viewName?.trim() || null
      if (patch.groupId !== undefined) account.groupId = patch.groupId

      if (patch.profileId !== undefined) {
        const taken = store.accounts.some(
          (a) => a.id !== accountId && setups.get(a.id)?.profileId === patch.profileId,
        )
        if (taken) throw new ApiError(409, 'Этот профиль уже занят другим аккаунтом')
        setup.profileId = patch.profileId
      }
      if (patch.folderId !== undefined) setup.folderId = patch.folderId

      if (patch.threadsPoll !== undefined) setup.threadsPoll = normalizePoll(patch.threadsPoll)
      if (patch.commentsPoll !== undefined) setup.commentsPoll = normalizePoll(patch.commentsPoll)
      if (patch.isActive !== undefined) {
        setup.isActive = patch.isActive
        // Так описано поведение бэкенда: вместе с флагом меняется и status.
        // Включение ставит ровно 'ok' и тем самым стирает прежние 'warning' и
        // 'error': аккаунт с протухшей сессией покажет зелёное «Работает» до
        // следующего опроса воркерами. Это осознанное решение, а не недосмотр:
        // править здесь нечего, логика живёт на бэкенде.
        account.status = patch.isActive ? 'ok' : 'disable'
      }

      return detailsOf(account)
    },

    async stats({ accountId, period }): Promise<AccountStats> {
      await latency()

      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')

      const current = sumDays(accountId, 0, period)
      const previous = sumDays(accountId, period, period)

      // Доля ключа в метриках аккаунта: разбивка складывается в плитки.
      const slice = (m: Metrics, weight: number): Metrics => ({
        keysComment: Math.round(m.keysComment * weight),
        keysDirect: Math.round(m.keysDirect * weight),
        noKey: 0,
        commentReplies: Math.round(m.commentReplies * weight),
        repliesSent: Math.round(m.repliesSent * weight),
        answered: Math.round(m.answered * weight),
        linksSent: Math.round(m.linksSent * weight),
        failed: Math.round(m.failed * weight),
      })

      const keys: KeyStatsRow[] = (store.keys.get(accountId) ?? []).map((k) => ({
        keywordId: Number(k.id.replace(/\D/g, '')) || null,
        name: k.word,
        description: k.product,
        link: `https://go.site/${k.word.toLowerCase()}`,
        isActive: true,
        current: slice(current, k.weight),
        previous: slice(previous, k.weight),
      }))

      const daily: DailyRow[] = []
      for (let i = 0; i < period; i++) {
        daily.push({
          date: dayIso(i),
          metrics: sumDays(accountId, i, 1),
          previous: sumDays(accountId, i + 1, 1),
        })
      }

      return { totals: { current, previous }, keys, daily }
    },

    async setArchived(accountId, archived): Promise<Account> {
      await latency(200)
      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')
      account.archivedAt = archived ? dayIso(0) : null
      return { ...account }
    },

    async setBot(accountId, active): Promise<Account> {
      await latency(200)
      const account = store.accounts.find((a) => a.id === accountId)
      if (!account) throw new ApiError(404, 'Аккаунт не найден')
      account.botActive = active
      return { ...account }
    },

    async create(input): Promise<Account> {
      await latency(500)

      const username = input.username.trim().replace(/^@/, '')
      if (store.accounts.some((a) => a.handle.slice(1).toLowerCase() === username.toLowerCase())) {
        throw new ApiError(409, `Аккаунт @${username} уже подключён`)
      }
      if (store.accounts.some((a) => a.id === input.profileId)) {
        throw new ApiError(409, 'Этот профиль уже занят другим аккаунтом')
      }

      const account: Account = {
        id: `NEW${store.accounts.length + 1}`,
        handle: `@${username}`,
        viewName: input.viewName?.trim() || null,
        photoUrl: null,
        groupId: input.groupId,
        status: 'ok',
        archivedAt: null,
        botActive: true,
        keys7d: 0,
      }

      store.accounts.push(account)
      store.history.set(account.id, [])
      store.keys.set(account.id, [])
      takenProfiles.add(input.profileId)

      return { ...account }
    },
  },

  vision: {
    async folders(): Promise<VisionFolder[]> {
      await latency(300)
      return MOCK_FOLDERS
    },

    async profiles(folderId): Promise<VisionProfile[]> {
      await latency(300)
      return MOCK_PROFILES.filter((p) => p.folderId === folderId).map((p) => ({
        ...p,
        isTaken: p.isTaken || takenProfiles.has(p.id),
      }))
    },
  },

  funnel: {
    async get(accountId): Promise<Funnel> {
      await latency()
      const funnel = funnelOf(accountId)
      return { ...funnel, keywords: funnel.keywords.map((k) => ({ ...k })) }
    },

    async update(accountId, patch): Promise<Funnel> {
      await latency(250)
      const funnel = funnelOf(accountId)
      // Пустая строка — это отсутствие ссылки, а не ссылка из пустоты.
      if (patch.link !== undefined) funnel.link = patch.link?.trim() || null
      return { ...funnel, keywords: funnel.keywords.map((k) => ({ ...k })) }
    },

    async createKeyword(accountId, input: CreateKeywordInput): Promise<Keyword> {
      await latency(350)
      const funnel = funnelOf(accountId)

      const name = input.name.trim()
      if (funnel.keywords.some((k) => k.name.toLowerCase() === name.toLowerCase())) {
        throw new ApiError(409, `Ключ «${name}» в этом аккаунте уже есть`)
      }

      const keyword: Keyword = {
        id: `${accountId}-${name}-${Date.now()}`,
        name,
        description: input.description?.trim() || null,
        triggers: input.triggers,
        matchMode: input.matchMode,
        link: null,
        isActive: true,
        copiedFromId: null,
      }
      funnel.keywords.push(keyword)
      return { ...keyword }
    },

    async copyKeyword(accountId, sourceKeywordId): Promise<Keyword> {
      await latency(350)
      const funnel = funnelOf(accountId)
      const { keyword: source } = findKeyword(sourceKeywordId)

      if (funnel.keywords.some((k) => k.name.toLowerCase() === source.name.toLowerCase())) {
        throw new ApiError(409, `Ключ «${source.name}» в этом аккаунте уже есть`)
      }

      const copy: Keyword = {
        ...source,
        id: `${accountId}-${source.name}-${Date.now()}`,
        link: null,
        isActive: true,
        copiedFromId: source.id,
      }
      funnel.keywords.push(copy)
      return { ...copy }
    },

    async updateKeyword(keywordId, patch): Promise<Keyword> {
      await latency(250)
      const { keyword } = findKeyword(keywordId)

      if (patch.name !== undefined) keyword.name = patch.name.trim()
      if (patch.description !== undefined) keyword.description = patch.description
      if (patch.triggers !== undefined) keyword.triggers = patch.triggers
      if (patch.matchMode !== undefined) keyword.matchMode = patch.matchMode
      if (patch.isActive !== undefined) keyword.isActive = patch.isActive
      if (patch.link !== undefined) keyword.link = patch.link?.trim() || null

      return { ...keyword }
    },

    async addReply(accountId, kind, text): Promise<ReplyVariants> {
      await latency(300)
      const funnel = funnelOf(accountId)
      const block = blockOf(funnel, kind)
      const value = validateReplyText(text, kind, block)

      block.variants.push({ id: newVariantId(), text: value, sent: 0 })
      return copyBlock(block)
    },

    async updateReply(accountId, kind, variantId, text): Promise<ReplyVariants> {
      await latency(300)
      const funnel = funnelOf(accountId)
      const block = blockOf(funnel, kind)

      const variant = block.variants.find((v) => v.id === variantId)
      if (!variant) throw new ApiError(404, 'Вариант ответа не найден')

      const value = validateReplyText(text, kind, block, variantId)
      if (value !== variant.text) {
        variant.text = value
        // Текст другой — старые отправки к нему не относятся.
        variant.sent = 0
      }
      return copyBlock(block)
    },

    async deleteReply(accountId, kind, variantId): Promise<ReplyVariants> {
      await latency(300)
      const funnel = funnelOf(accountId)
      const block = blockOf(funnel, kind)

      const index = block.variants.findIndex((v) => v.id === variantId)
      if (index < 0) throw new ApiError(404, 'Вариант ответа не найден')

      block.variants.splice(index, 1)
      block.recent = block.recent.filter((id) => id !== variantId)
      return copyBlock(block)
    },

    async templates(accountId, query): Promise<KeywordTemplate[]> {
      await latency(300)

      // Прогреваем воронки первых аккаунтов, чтобы было из чего выбирать.
      for (const account of store.accounts.slice(0, 12)) funnelOf(account.id)

      const q = query.trim().toLowerCase()
      const out: KeywordTemplate[] = []

      for (const funnel of funnels.values()) {
        if (funnel.accountId === accountId) continue
        const account = store.accounts.find((a) => a.id === funnel.accountId)
        if (!account) continue

        for (const k of funnel.keywords) {
          if (q && !k.name.toLowerCase().includes(q) && !account.handle.toLowerCase().includes(q)) {
            continue
          }
          out.push({
            id: k.id,
            name: k.name,
            description: k.description,
            triggers: k.triggers,
            matchMode: k.matchMode,
            accountId: account.id,
            accountHandle: account.handle,
          })
        }
      }

      return out.slice(0, 40)
    },
  },

  stats: {
    async groupMenu({ includeArchived }): Promise<GroupMenu> {
      await latency(160)

      const visible = store.accounts.filter((a) => includeArchived || !isArchived(a))

      return {
        total: visible.length,
        groups: store.groups.map((g) => ({
          id: g.id,
          name: g.name,
          color: g.color,
          accountsCount: visible.filter((a) => a.groupId === g.id).length,
        })),
      }
    },

    async overview({ groupId, period, includeArchived }) {
      await latency()

      const visible = store.accounts.filter(
        (a) => (includeArchived || !isArchived(a)) && (groupId === 'all' || a.groupId === groupId),
      )

      const totals = {
        current: totalOf(visible, 0, period),
        previous: totalOf(visible, period, period),
      }

      if (groupId !== 'all') {
        const group = store.groups.find((g) => g.id === groupId)
        if (!group) throw new ApiError(404, 'Группа не найдена')

        const rows = visible
          .slice()
          .sort(byId)
          .map((a) => accountRow(a, period))

        const overview: Overview = {
          scope: 'accounts',
          totals,
          rows,
          accountsCount: visible.length,
        }
        return overview
      }

      const rows = store.groups.map<OverviewGroupRow>((g) => {
        const accounts = visible.filter((a) => a.groupId === g.id)
        return {
          kind: 'group',
          id: g.id,
          name: g.name,
          color: g.color,
          accountsCount: accounts.length,
          metrics: {
            current: totalOf(accounts, 0, period),
            previous: totalOf(accounts, period, period),
          },
          accounts: accounts
            .slice()
            .sort(byId)
            .map((a) => accountRow(a, period)),
        }
      })

      const overview: Overview = {
        scope: 'groups',
        totals,
        rows,
        accountsCount: visible.length,
      }
      return overview
    },
  },
}

const byId = (a: Account, b: Account) =>
  a.id.localeCompare(b.id, 'en', { numeric: true })

/* ---------------------- карточка подключения ---------------------- */

interface MockSetup {
  isActive: boolean
  createdAt: string | null
  folderId: string | null
  profileId: string | null
  threadsPoll: PollInterval
  commentsPoll: PollInterval
  threadsPolledAt: string | null
  commentsPolledAt: string | null
}

const UNIT_MINUTES: Record<PollUnit, number> = { minutes: 1, hours: 60, days: 1440 }

/**
 * Повторяем поведение бэкенда: интервал хранится длительностью и отдаётся
 * в самой крупной единице, на которую делится нацело. Без этого на моках
 * не увидеть самого заметного для формы эффекта: отправил 120 минут — вернулось 2 часа.
 */
function normalizePoll(p: PollInterval): PollInterval {
  const minutes = Math.max(1, Math.round(p.every)) * UNIT_MINUTES[p.unit]
  if (minutes % UNIT_MINUTES.days === 0) return { every: minutes / UNIT_MINUTES.days, unit: 'days' }
  if (minutes % UNIT_MINUTES.hours === 0)
    return { every: minutes / UNIT_MINUTES.hours, unit: 'hours' }
  return { every: minutes, unit: 'minutes' }
}

const minutesAgo = (minutes: number): string =>
  new Date(Date.now() - minutes * 60_000).toISOString()

const setups = new Map<string, MockSetup>()

function setupOf(accountId: string): MockSetup {
  let setup = setups.get(accountId)
  if (!setup) {
    // Раскидываем аккаунты по моковым папкам, чтобы селекты были заполнены.
    const index = store.accounts.findIndex((a) => a.id === accountId)
    const profile = MOCK_PROFILES[index % MOCK_PROFILES.length]
    setup = {
      isActive: index % 7 !== 0,
      // У каждого пятого даты нет: так у старых аккаунтов на бэкенде.
      createdAt: index % 5 === 0 ? null : dayIso(20 + (index % 40)),
      folderId: profile?.folderId ?? null,
      profileId: profile?.id ?? null,
      threadsPoll: { every: 10, unit: 'minutes' },
      commentsPoll: { every: 15, unit: 'minutes' },
      // У каждого третьего опрос ещё не запускался — видно, как выглядит null.
      threadsPolledAt: index % 3 === 0 ? null : minutesAgo(2 + (index % 9)),
      commentsPolledAt: index % 4 === 0 ? null : minutesAgo(1 + (index % 14)),
    }
    setups.set(accountId, setup)
  }
  return setup
}

const detailsOf = (account: Account): AccountDetails => ({
  ...account,
  ...setupOf(account.id),
})

/* ---------------------- воронки и ключи ---------------------- */

/** Воронки строим лениво из тех же ключей, что считает статистика. */
const funnels = new Map<string, Funnel>()

let variantSeq = 0
const newVariantId = () => `v${(++variantSeq).toString(36)}${Date.now().toString(36).slice(-4)}`

function makeReplies(
  accountId: string,
  prefix: string,
  source: Array<[string, number]>,
): ReplyVariants {
  const variants: ReplyVariant[] = source.map(([text, sent], i) => ({
    id: `${prefix}${i}-${accountId}`,
    text,
    sent,
  }))
  return { variants, recent: variants.slice(0, 2).map((v) => v.id) }
}

/** Лимиты Instagram: столько символов влезает в ответ. */
const TEXT_LIMIT: Record<ReplyKind, number> = {
  comment: 2200,
  dm: 1000,
  greeting: 1000,
  greeting_yes: 1000,
  greeting_no: 1000,
}
const ALLOWED_TOKENS = ['{username}', '{link}']

/** Те же проверки, что обещает бэкенд: фронт не должен быть единственным. */
function validateReplyText(text: string, kind: ReplyKind, block: ReplyVariants, skipId?: string) {
  const value = text.trim()
  if (!value) throw new ApiError(400, 'Текст ответа не может быть пустым')

  const limit = TEXT_LIMIT[kind]
  if (value.length > limit) {
    throw new ApiError(400, `Текст длиннее ${limit} символов`)
  }

  const unknown = (value.match(/\{[^}]*\}/g) ?? []).find((m) => !ALLOWED_TOKENS.includes(m))
  if (unknown) {
    throw new ApiError(400, `Неизвестная подстановка ${unknown}. Можно: {username}, {link}`)
  }

  if (block.variants.length >= 20 && !skipId) {
    throw new ApiError(400, 'Вариантов не больше 20')
  }

  const clash = block.variants.some(
    (v) => v.id !== skipId && v.text.toLowerCase() === value.toLowerCase(),
  )
  if (clash) throw new ApiError(409, 'Такой вариант ответа уже есть')

  return value
}

const BLOCK_FIELD = {
  comment: 'commentReplies',
  dm: 'dmReplies',
  greeting: 'greetingReplies',
  greeting_yes: 'greetingYesReplies',
  greeting_no: 'greetingNoReplies',
} as const

const blockOf = (funnel: Funnel, kind: ReplyKind): ReplyVariants => funnel[BLOCK_FIELD[kind]]

const copyBlock = (block: ReplyVariants): ReplyVariants => ({
  variants: block.variants.map((v) => ({ ...v })),
  recent: [...block.recent],
})

function buildFunnel(accountId: string): Funnel {
  const keywords: Keyword[] = (store.keys.get(accountId) ?? []).map((k, i) => ({
    id: k.id,
    name: k.word,
    description: k.product,
    triggers: triggersFor(k.word),
    matchMode: matchModeFor(k.word, i),
    link: `https://go.site/${k.word.toLowerCase()}`,
    isActive: i !== 2,
    copiedFromId: null,
  }))

  return {
    id: `funnel-${accountId}`,
    accountId,
    isActive: true,
    link: 'https://go.site/default',
    commentReplies: makeReplies(accountId, 'c', COMMENT_VARIANTS),
    dmReplies: makeReplies(accountId, 'd', DM_VARIANTS),
    greetingReplies: makeReplies(accountId, 'g', GREETING_VARIANTS),
    greetingYesReplies: makeReplies(accountId, 'gy', GREETING_YES_VARIANTS),
    greetingNoReplies: makeReplies(accountId, 'gn', GREETING_NO_VARIANTS),
    greetingAvailable: true,
    keywords,
  }
}

function funnelOf(accountId: string): Funnel {
  if (!store.accounts.some((a) => a.id === accountId)) {
    throw new ApiError(404, 'Аккаунт не найден')
  }
  let funnel = funnels.get(accountId)
  if (!funnel) {
    funnel = buildFunnel(accountId)
    funnels.set(accountId, funnel)
  }
  return funnel
}

function findKeyword(keywordId: string): { funnel: Funnel; keyword: Keyword } {
  for (const funnel of funnels.values()) {
    const keyword = funnel.keywords.find((k) => k.id === keywordId)
    if (keyword) return { funnel, keyword }
  }
  throw new ApiError(404, 'Ключ не найден')
}

/* ---------------------- справочники Vision ---------------------- */

const MOCK_FOLDERS: VisionFolder[] = [
  { id: 'f_us', name: 'Блогеры US', icon: 'folder', color: '#8b7bff' },
  { id: 'f_eu', name: 'Блогеры EU', icon: 'folder', color: '#3ddc97' },
  { id: 'f_test', name: 'Тестовые профили', icon: 'folder', color: '#f2b84b' },
]

const MOCK_PROFILES: VisionProfile[] = [
  { id: 'p_us_1', folderId: 'f_us', name: 'US-01', status: 'active', running: true, isTaken: false, takenBy: null },
  { id: 'p_us_2', folderId: 'f_us', name: 'US-02', status: 'active', running: false, isTaken: true, takenBy: 'wanda.after60' },
  { id: 'p_us_3', folderId: 'f_us', name: 'US-03', status: 'stopped', running: false, isTaken: false, takenBy: null },
  { id: 'p_eu_1', folderId: 'f_eu', name: 'EU-01', status: 'active', running: true, isTaken: false, takenBy: null },
  { id: 'p_eu_2', folderId: 'f_eu', name: 'EU-02', status: 'active', running: false, isTaken: true, takenBy: 'loretta.glow' },
  { id: 'p_test_1', folderId: 'f_test', name: 'TEST-01', status: 'active', running: false, isTaken: false, takenBy: null },
]

/** Профили, занятые за время жизни страницы. */
const takenProfiles = new Set<string>()

/** Показываем на странице входа, пока работаем на моках. */
export const DEMO_CREDENTIALS = DEMO
