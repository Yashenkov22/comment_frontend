/* ========================================================================
 * Домен автоответчика. Имена полей — то, что фронт ждёт от бэкенда;
 * при появлении API их можно оставить как есть или смапить в src/api/*.
 * ===================================================================== */

/** Состояние подключения аккаунта — accounts.status в базе. */
/**
 * Состояние подключения из accounts.status. 'disable' — опрос выключен руками,
 * то есть не поломка: в фильтр «Проблемы» такие аккаунты не попадают.
 */
export type AccountStatus = 'ok' | 'warning' | 'error' | 'disable'

export interface User {
  id: string
  login: string
  name: string
  role: 'admin' | 'operator'
  /** Права, как их отдаёт /auth/me. */
  scopes: string[]
  /** Что показывать в панели — источник правды для меню. */
  features: string[]
}

export interface Group {
  id: string
  name: string
  /** HEX из палитры, метка группы в списках и таблицах. */
  color: string
}

export interface Account {
  /** Идентификатор аккаунта. Строка, потому что живёт в адресе страницы. */
  id: string
  /** Ник в Instagram с «@». */
  handle: string
  /** Отображаемое имя. null — показываем ник. */
  viewName: string | null
  /** Аватар из Instagram. */
  photoUrl: string | null
  /** 'none' — аккаунт без группы. */
  groupId: string
  status: AccountStatus
  /** Дата ухода в архив, ISO. null — аккаунт активен. */
  archivedAt: string | null
  /** Воронка включена: тумблер «бот отвечает» в шапке. */
  botActive: boolean
  /** Ключей за последние 7 дней — колонка в списке. */
  keys7d: number
}

/** Метрики за период или за день. */
export interface Metrics {
  /** Ключ написали в комментарии. */
  keysComment: number
  /** Ключ написали сразу в директ. */
  keysDirect: number
  /** Сообщение в директ без ключа — его ведёт воронка директа. */
  noKey: number
  /** Сколько сообщений бот отправил в директ. */
  repliesSent: number
  /** Сколько людей ответили боту: нажали кнопку или написали. */
  answered: number
  /** Бот ответил под комментарием — второй шаг воронки. */
  commentReplies: number
  /** Ссылок отправлено — последний шаг воронки. */
  linksSent: number
  /** Не доставлено: закрыт директ, лимит API, истёк доступ. */
  failed: number
}

/** Значение метрик с сопоставимым прошлым периодом. */
export interface MetricsPair {
  current: Metrics
  previous: Metrics
}

export type PeriodDays = 1 | 7 | 30

/* ---------------------- запросы и ответы API ---------------------- */

export interface Credentials {
  login: string
  password: string
}

export interface Session {
  token: string
  user: User
}

export interface OverviewQuery {
  /** 'all' — свод по всем группам. */
  groupId: string | 'all'
  period: PeriodDays
  /** Учитывать архивные аккаунты. */
  includeArchived: boolean
}

export interface OverviewAccountRow {
  kind: 'account'
  id: string
  handle: string
  /** Аватар из Instagram, если бэкенд его знает. */
  photoUrl: string | null
  /** active | inactive | archived. */
  status: string
  /** 'none' — аккаунт без группы. */
  groupId: string
  archivedAt: string | null
  metrics: MetricsPair
}

export interface OverviewGroupRow {
  kind: 'group'
  id: string
  name: string
  color: string
  accountsCount: number
  metrics: MetricsPair
  accounts: OverviewAccountRow[]
}

export type OverviewRow = OverviewGroupRow | OverviewAccountRow

export interface Overview {
  /** 'groups' — строки раскрываются в аккаунты, 'accounts' — плоский список. */
  scope: 'groups' | 'accounts'
  totals: MetricsPair
  rows: OverviewRow[]
  /** Сколько аккаунтов попало в расчёт. */
  accountsCount: number
}

/** Строка таблицы на экране «Группы». */
export interface GroupSummary extends Group {
  /** Активных аккаунтов. */
  accountsCount: number
  archivedCount: number
  /** Активных аккаунтов с проблемой подключения. */
  problemsCount: number
  /** Ключей за последние 7 дней по всей группе. */
  keys7d: number
}

export interface GroupInput {
  name: string
  color: string
}

export interface GroupPatch {
  name?: string
  color?: string
}

/** Пункт переключателя группы на «Обзоре». */
export interface GroupOption {
  /** 'none' — служебная «Без группы», её тоже можно выбрать. */
  id: string
  name: string
  color: string
  accountsCount: number
}

/** Ответ меню групп: пункты и число аккаунтов для «Все группы». */
export interface GroupMenu {
  total: number
  groups: GroupOption[]
}

/* ---------------------- статистика аккаунта ---------------------- */

/** Шаг воронки «путь по шагам». */
export interface FunnelStep {
  label: string
  value: number
  /** Подпись справа: «100%», «из 214». */
  note: string
  /** Шаг-потеря, рисуется красным: «не доставлено». */
  loss?: boolean
}

export interface KeyStatsRow {
  /** null — ключ удалён, а события по нему остались. */
  keywordId: number | null
  name: string | null
  description: string | null
  link: string | null
  isActive: boolean
  current: Metrics
  previous: Metrics
}

/** Строка таблицы «по дням»: день и предыдущий, чтобы считать стрелки. */
export interface DailyRow {
  date: string
  metrics: Metrics
  previous: Metrics
}

export interface AccountStats {
  totals: MetricsPair
  keys: KeyStatsRow[]
  /** Свежий день первым. */
  daily: DailyRow[]
}

export interface AccountStatsQuery {
  accountId: string
  period: PeriodDays
}

/* ---------------------- подключение аккаунта ---------------------- */

/** Папка профилей в Vision. */
export interface VisionFolder {
  id: string
  name: string
  icon: string | null
  color: string | null
}

/** Профиль браузера в Vision: через него аккаунт заходит в Instagram. */
export interface VisionProfile {
  id: string
  folderId: string
  name: string
  /** Состояние профиля в Vision, как его отдаёт сам Vision. */
  status: string | null
  running: boolean | null
  /** Профиль уже привязан к аккаунту — выбрать нельзя. */
  isTaken: boolean
  takenBy: string | null
}

/** Карточка аккаунта на подвкладке «Подключение». */
export type PollUnit = 'minutes' | 'hours' | 'days'

/**
 * Как часто бэкенд ходит за новыми данными. Бэкенд хранит длительность
 * и отдаёт её в самой крупной единице, на которую делится нацело, поэтому
 * ответ может не совпасть с отправленным: 120 минут вернутся как 2 часа.
 * В форме показываем именно то, что пришло в ответе.
 */
export interface PollInterval {
  /** Не меньше 1. */
  every: number
  unit: PollUnit
}

export interface AccountDetails extends Account {
  /** Опрос аккаунта воркерами. Это не тумблер «бот отвечает», только показ. */
  isActive: boolean
  /** null — у старых аккаунтов дата не заполнена. */
  createdAt: string | null
  folderId: string | null
  profileId: string | null
  /** Как часто парсить чаты (директ). */
  threadsPoll: PollInterval
  /** Как часто парсить комментарии (уведомления). */
  commentsPoll: PollInterval
  /** Когда парсинг чатов запускался в последний раз. null — ещё ни разу. */
  threadsPolledAt: string | null
  commentsPolledAt: string | null
}

/** Что можно поменять на «Подключении». Шлём только изменённое. */
export interface AccountPatch {
  viewName?: string | null
  /** 'none' — убрать из группы. */
  groupId?: string
  folderId?: string
  profileId?: string
  threadsPoll?: PollInterval
  commentsPoll?: PollInterval
  /** Плановый опрос аккаунта. Это не botActive: тот на своей ручке и в воронке. */
  isActive?: boolean
}

export interface CreateAccountInput {
  username: string
  groupId: string
  folderId: string
  profileId: string
  viewName?: string
}

/* ---------------------- воронка и ключи ---------------------- */

/** Как ключ ищет триггер в тексте. */
export type KeywordMatch = 'exact' | 'contains' | 'fuzzy'

export interface Keyword {
  id: string
  /** Название ключа: KNEES. Уникально внутри воронки. */
  name: string
  /** Что это за продукт — подпись под названием в списке. */
  description: string | null
  /** Слова, на которые ключ срабатывает. */
  triggers: string[]
  matchMode: KeywordMatch
  /** Своя ссылка ключа. null — берётся ссылка воронки. */
  link: string | null
  isActive: boolean
  /** Ключ скопирован с другого — id источника. */
  copiedFromId: string | null
}

/** Какой блок ответов правим. */
export type ReplyKind = 'comment' | 'dm' | 'greeting' | 'greeting_yes' | 'greeting_no'

export interface ReplyVariant {
  /** Стабильный id. Пустой — бэкенд отдал старый формат, правка недоступна. */
  id: string
  text: string
  /** Сколько раз бот отправил этот вариант, за всё время. */
  sent: number
}

/** Варианты одного шага ответа. Бот чередует их, чтобы не выглядеть ботом. */
export interface ReplyVariants {
  variants: ReplyVariant[]
  /** id последних отправленных: заполняет бот, фронт только читает. */
  recent: string[]
}

export interface Funnel {
  id: string
  accountId: string
  /** Выключенная воронка не реагирует ни на один ключ. */
  isActive: boolean
  link: string | null
  /** Шаг 2. Общие для всех ключей аккаунта: лежат на воронке. */
  commentReplies: ReplyVariants
  /** Шаг 3. Тоже общие для всех ключей аккаунта. */
  dmReplies: ReplyVariants
  /** «Воронка директа»: приветствие с вопросом. */
  greetingReplies: ReplyVariants
  /** «Воронка директа»: ответ на «да». */
  greetingYesReplies: ReplyVariants
  /** «Воронка директа»: ответ на «нет». */
  greetingNoReplies: ReplyVariants
  /**
   * Бэкенд вернул блоки приветствия. false — их ещё нет в ответе,
   * и правка «Воронки директа» недоступна: ручки отклонят такой kind.
   */
  greetingAvailable: boolean
  keywords: Keyword[]
}

/** Ключ другого аккаунта — источник для копирования. */
export interface KeywordTemplate {
  id: string
  name: string
  description: string | null
  triggers: string[]
  matchMode: KeywordMatch
  accountId: string
  accountHandle: string
}

export interface CreateKeywordInput {
  name: string
  description?: string
  triggers: string[]
  matchMode: KeywordMatch
}

export interface UpdateKeywordInput {
  name?: string
  description?: string | null
  triggers?: string[]
  matchMode?: KeywordMatch
  isActive?: boolean
  /** null — убрать свою ссылку и вернуться к ссылке воронки. */
  link?: string | null
}

/** Пока правится только ссылка по умолчанию. */
export interface UpdateFunnelInput {
  link?: string | null
}
