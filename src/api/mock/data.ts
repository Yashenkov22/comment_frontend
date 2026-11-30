import type { Account, Group, Metrics } from '@/types'

/* ========================================================================
 * Моковые данные. Перенесены из концепта: тот же генератор, те же цифры.
 * Исчезнут вместе с mock-адаптером, когда появится бэкенд.
 * ===================================================================== */

export const HISTORY_DAYS = 60

/** Детерминированный ПСЧ: данные одинаковы при каждой перезагрузке. */
function rng(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const FIRST = [
  'linda', 'susan', 'karen', 'nancy', 'betty', 'helen', 'sandra', 'donna', 'carol', 'ruth',
  'sharon', 'michelle', 'laura', 'sarah', 'kim', 'deb', 'joan', 'judy', 'rose', 'janet',
  'gloria', 'teresa', 'ann', 'diane', 'alice', 'jean', 'julie', 'martha', 'lois', 'peggy',
]
const SUFFIX = [
  '.after60', '.at58', '_daily', '.home', '.walks', '.garden', '_glow', '.moves', '.knits',
  '_bakes', '.stretch', '_life',
]

interface SeedAccount {
  handle: string
  /** База метрик: [ключи в комментах, ключи в директ, без ключа]. */
  base: [number, number, number]
  status?: Account['status']
  /** Сколько дней назад ушёл в архив. */
  archivedDaysAgo?: number
}

interface SeedGroup {
  id: string
  name: string
  color: string
  fromCluster: boolean
  prefix: string
  accounts: SeedAccount[]
  /** Сколько аккаунтов догенерировать. */
  generate: number
}

const SEED: SeedGroup[] = [
  {
    id: 'j',
    name: 'Суставы 60+',
    color: '#8b7bff',
    fromCluster: true,
    prefix: 'J',
    generate: 44,
    accounts: [
      { handle: '@wanda.after60', base: [30, 9, 7], status: 'ok' },
      { handle: '@cheryl.walks', base: [18, 6, 5], status: 'warning' },
      { handle: '@cari.garden', base: [15, 5, 6], status: 'ok' },
      { handle: '@maureen.knits', base: [10, 3, 2], status: 'ok' },
      { handle: '@traci.moves', base: [12, 4, 3], status: 'ok', archivedDaysAgo: 9 },
    ],
  },
  {
    id: 's',
    name: 'Кожа 50+',
    color: '#3ddc97',
    fromCluster: true,
    prefix: 'SK',
    generate: 37,
    accounts: [
      { handle: '@loretta.glow', base: [14, 4, 4], status: 'ok' },
      { handle: '@tess.daily', base: [11, 3, 3], status: 'ok' },
      { handle: '@wilma.skin', base: [9, 3, 2], status: 'ok' },
      { handle: '@gail.at55', base: [7, 2, 3], status: 'ok' },
    ],
  },
  {
    id: 't',
    name: 'Тест прогрева',
    color: '#f2b84b',
    fromCluster: false,
    prefix: 'TP',
    generate: 27,
    accounts: [
      { handle: '@donna.walks', base: [4, 1, 1], status: 'ok' },
      { handle: '@june.home', base: [3, 1, 1], status: 'ok' },
      { handle: '@irene.bakes', base: [2, 1, 0], status: 'ok' },
    ],
  },
]

/** Группа-приёмник: аккаунты удалённых групп и только что подключённые. */
export const NO_GROUP: Group = {
  id: 'none',
  name: 'Без группы',
  color: '#464654',
}

/** Полночь сегодняшнего дня — точка отсчёта всей истории. */
function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

const TODAY = startOfToday()

/** ISO-дата (без времени) для дня «i дней назад». */
export function dayIso(daysAgo: number): string {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - daysAgo)
  return d.toISOString().slice(0, 10)
}

const ZERO_DAY: Metrics = {
  keysComment: 0,
  keysDirect: 0,
  noKey: 0,
  commentReplies: 0,
  repliesSent: 0,
  answered: 0,
  linksSent: 0,
  failed: 0,
}

/**
 * История метрик аккаунта. Индекс 0 — сегодня, дальше в прошлое.
 * Тренд: лёгкая волна плюс медленное затухание, как в концепте.
 */
function buildSeries(seed: SeedAccount): Metrics[] {
  const charSum = [...seed.handle].reduce((acc, ch) => acc + ch.charCodeAt(0), 7)
  const r = rng(charSum * 97)
  const out: Metrics[] = []
  const [b0, b1, b2] = seed.base

  for (let i = 0; i < HISTORY_DAYS; i++) {
    const archivedBefore =
      seed.archivedDaysAgo !== undefined && i < seed.archivedDaysAgo
    if (archivedBefore) {
      out.push({ ...ZERO_DAY })
      continue
    }

    const wave = 1 + 0.25 * Math.sin(i * 0.9 + seed.handle.length) + r() * 0.25
    const f = wave * (1 - i * 0.004)
    const keysComment = Math.round(b0 * f)
    const keysDirect = Math.round(b1 * f)
    const noKey = Math.round(b2 * f * (0.7 + r() * 0.6))
    const incoming = keysComment + keysDirect + noKey
    const failed = Math.round(incoming * (0.02 + r() * 0.04))
    const repliesSent = Math.max(0, incoming - failed)
    const answered = Math.round(repliesSent * (0.38 + r() * 0.16))
    const commentReplies = Math.round(keysComment * 0.97)
    const linksSent = Math.round(answered * 0.95)

    out.push({
      keysComment,
      keysDirect,
      noKey,
      commentReplies,
      repliesSent,
      answered,
      linksSent,
      failed,
    })
  }
  return out
}

/** Ключ аккаунта: слово, продукт и доля в метриках аккаунта. */
export interface AccountKey {
  id: string
  word: string
  product: string
  weight: number
}

const KEY_POOL: Array<{ word: string; product: string }> = [
  { word: 'KNEES', product: 'гайд «Колени без таблеток»' },
  { word: 'WEIGHT', product: 'вес после 60' },
  { word: 'SLEEP', product: 'сон без таблеток' },
  { word: 'SKIN', product: 'уход за кожей 50+' },
  { word: 'BACK', product: 'спина без боли' },
  { word: 'ENERGY', product: 'энергия после 55' },
]

/**
 * Ключи аккаунта. Веса нормируются, поэтому разбивка по ключам
 * складывается ровно в метрики аккаунта — на экране это видно.
 */
function buildKeys(accountId: string): AccountKey[] {
  const seed = [...accountId].reduce((acc, ch) => acc + ch.charCodeAt(0), 11)
  const r = rng(seed * 31)
  const count = 1 + Math.floor(r() * 3)

  const picked: Array<{ word: string; product: string }> = []
  const pool = [...KEY_POOL]
  for (let i = 0; i < count && pool.length; i++) {
    const [item] = pool.splice(Math.floor(r() * pool.length), 1)
    if (item) picked.push(item)
  }

  const raw = picked.map(() => 0.3 + r())
  const total = raw.reduce((s, v) => s + v, 0) || 1

  return picked.map((item, i) => ({
    id: `${accountId}-${item.word}`,
    word: item.word,
    product: item.product,
    weight: (raw[i] ?? 1) / total,
  }))
}

/**
 * Варианты ответов воронки — общие для всех ключей аккаунта.
 * Подстановка только {username} и {link}: {first_name} бэкенд не поддерживает.
 */
export const COMMENT_VARIANTS: Array<[string, number]> = [
  ['Sent it to your DMs 💌', 124],
  ['Done! Check your messages, {username}', 61],
  ['On its way 🙌', 38],
]

export const DM_VARIANTS: Array<[string, number]> = [
  ["Hi {username}! Here's the guide I promised: {link}", 96],
  ['Hey! How long has this been bothering you?', 44],
]

/** «Воронка директа»: приветствие и ответы на «да» и «нет». */
export const GREETING_VARIANTS: Array<[string, number]> = [
  ["Hi {username}! I'm away right now, but I can send you my free guide. Want it?", 58],
  ["Hey, thanks for writing 💛 Can't reply live now. Would a free guide help?", 47],
]

export const GREETING_YES_VARIANTS: Array<[string, number]> = [
  ['Here it is 💛 {link}', 31],
]

export const GREETING_NO_VARIANTS: Array<[string, number]> = [
  ["No problem! I'll write back when I'm online 🙂", 12],
]

const MATCH_MODES = ['exact', 'contains'] as const

/** Триггеры ключа: само слово, его нижний регистр и русский синоним. */
export function triggersFor(word: string): string[] {
  const ru: Record<string, string> = {
    KNEES: 'колени',
    WEIGHT: 'вес',
    SLEEP: 'сон',
    SKIN: 'кожа',
    BACK: 'спина',
    ENERGY: 'энергия',
  }
  const list = [word, word.toLowerCase()]
  const translated = ru[word]
  if (translated) list.push(translated)
  return list
}

export function matchModeFor(word: string, index: number): (typeof MATCH_MODES)[number] {
  return MATCH_MODES[(word.length + index) % MATCH_MODES.length] ?? 'contains'
}

export interface MockStore {
  groups: Group[]
  accounts: Account[]
  /** История по id аккаунта: индекс 0 — сегодня. */
  history: Map<string, Metrics[]>
  /** Ключи по id аккаунта. */
  keys: Map<string, AccountKey[]>
}

function build(): MockStore {
  const groups: Group[] = []
  const accounts: Account[] = []
  const history = new Map<string, Metrics[]>()
  const keys = new Map<string, AccountKey[]>()
  const r = rng(42)

  for (const g of SEED) {
    groups.push({ id: g.id, name: g.name, color: g.color })

    const seeds: SeedAccount[] = [...g.accounts]

    for (let i = 0; i < g.generate; i++) {
      const x = r()
      const status: Account['status'] = x < 0.05 ? 'error' : x < 0.1 ? 'warning' : 'ok'
      const first = FIRST[Math.floor(r() * FIRST.length)] ?? 'linda'
      const suffix = SUFFIX[Math.floor(r() * SUFFIX.length)] ?? '_daily'
      const tail = i % 3 ? '' : String(Math.floor(r() * 90 + 10))
      const seed: SeedAccount = {
        handle: `@${first}${suffix}${tail}`,
        base: [
          Math.round(3 + r() * 16),
          Math.round(1 + r() * 5),
          Math.round(r() * 5),
        ],
        status,
      }
      if (r() < 0.06) seed.archivedDaysAgo = Math.floor(4 + r() * 40)
      seeds.push(seed)
    }

    seeds.forEach((seed, i) => {
      const id = `${g.prefix}${String(i + 1).padStart(3, '0')}`
      accounts.push({
        id,
        handle: seed.handle,
        viewName: null,
        photoUrl: null,
        groupId: g.id,
        status: seed.status ?? 'ok',
        archivedAt:
          seed.archivedDaysAgo !== undefined ? dayIso(seed.archivedDaysAgo) : null,
        botActive: true,
        keys7d: 0,
      })
      history.set(id, buildSeries(seed))
      keys.set(id, buildKeys(id))
    })
  }

  return { groups, accounts, history, keys }
}

/** Единое хранилище мока на время жизни страницы. */
export const store: MockStore = build()

export const ZERO: Metrics = { ...ZERO_DAY }

/** Сумма метрик за n дней начиная с offset дней назад. */
export function sumDays(accountId: string, offset: number, n: number): Metrics {
  const days = store.history.get(accountId)
  if (!days) return { ...ZERO }
  const acc: Metrics = { ...ZERO }
  for (let i = offset; i < offset + n && i < days.length; i++) {
    const d = days[i]
    if (!d) continue
    acc.keysComment += d.keysComment
    acc.keysDirect += d.keysDirect
    acc.noKey += d.noKey
    acc.commentReplies += d.commentReplies
    acc.repliesSent += d.repliesSent
    acc.answered += d.answered
    acc.linksSent += d.linksSent
    acc.failed += d.failed
  }
  return acc
}

export function addMetrics(a: Metrics, b: Metrics): Metrics {
  return {
    keysComment: a.keysComment + b.keysComment,
    keysDirect: a.keysDirect + b.keysDirect,
    noKey: a.noKey + b.noKey,
    commentReplies: a.commentReplies + b.commentReplies,
    repliesSent: a.repliesSent + b.repliesSent,
    answered: a.answered + b.answered,
    linksSent: a.linksSent + b.linksSent,
    failed: a.failed + b.failed,
  }
}
