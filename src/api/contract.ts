import type {
  Account,
  AccountDetails,
  AccountPatch,
  AccountStats,
  AccountStatsQuery,
  CreateAccountInput,
  CreateKeywordInput,
  Credentials,
  Funnel,
  GroupInput,
  GroupMenu,
  GroupPatch,
  Keyword,
  KeywordTemplate,
  ReplyKind,
  UpdateFunnelInput,
  ReplyVariants,
  UpdateKeywordInput,
  GroupSummary,
  Overview,
  OverviewQuery,
  Session,
  User,
  VisionFolder,
  VisionProfile,
} from '@/types'

/**
 * Контракт между фронтом и бэкендом.
 * Реализации: mock (src/api/mock/adapter.ts) и http (src/api/http.ts).
 * Компоненты работают только через него и о транспорте не знают.
 */
export interface Api {
  auth: {
    login(credentials: Credentials): Promise<Session>
    /** Проверка сохранённого токена при старте приложения. */
    me(): Promise<User>
    logout(): Promise<void>
  }
  /** Экран «Группы». */
  groups: {
    list(): Promise<GroupSummary[]>
    create(input: GroupInput): Promise<GroupSummary>
    update(groupId: string, patch: GroupPatch): Promise<GroupSummary>
    /** Аккаунты не удаляются: уходят в «Без группы». */
    remove(groupId: string): Promise<void>
    /** Массовое добавление: одним запросом, а не по аккаунту. */
    addAccounts(groupId: string, accountIds: string[]): Promise<GroupSummary>
    removeAccount(groupId: string, accountId: string): Promise<GroupSummary>
  }
  accounts: {
    /** Весь список целиком, архивные включительно: Ctrl+K ищет по всем. */
    list(): Promise<Account[]>
    /**
     * Вкладка «Статистика» карточки аккаунта: плитки, разбивка по ключам
     * и таблица по дням за выбранный период. Воронку фронт собирает сам
     * из тех же метрик, чтобы шаги не разъехались с плитками.
     */
    stats(query: AccountStatsQuery): Promise<AccountStats>
    /** Кнопка «В архив» / «Вернуть из архива». */
    setArchived(accountId: string, archived: boolean): Promise<Account>
    /** Тумблер «бот отвечает» в шапке карточки. */
    setBot(accountId: string, active: boolean): Promise<Account>
    /** Подключение нового аккаунта. Возвращает его же строкой списка. */
    create(input: CreateAccountInput): Promise<Account>
    /** Подвкладка «Подключение»: карточка аккаунта целиком. */
    details(accountId: string): Promise<AccountDetails>
    /** Правка полей карточки. Возвращает обновлённую карточку. */
    update(accountId: string, patch: AccountPatch): Promise<AccountDetails>
  }

  /** Справочники браузерных профилей: через них аккаунт заходит в Instagram. */
  vision: {
    folders(): Promise<VisionFolder[]>
    profiles(folderId: string): Promise<VisionProfile[]>
  }

  /** Подвкладка «Ключи»: воронка аккаунта и её ключи. */
  funnel: {
    /** Воронка со всеми ключами: один запрос на всю подвкладку. */
    get(accountId: string): Promise<Funnel>
    /** Ссылка по умолчанию для {link}. Ответ — вся воронка. */
    update(accountId: string, patch: UpdateFunnelInput): Promise<Funnel>
    createKeyword(accountId: string, input: CreateKeywordInput): Promise<Keyword>
    /** Копия ключа другого аккаунта в воронку этого. */
    copyKeyword(accountId: string, sourceKeywordId: string): Promise<Keyword>
    updateKeyword(keywordId: string, patch: UpdateKeywordInput): Promise<Keyword>
    /**
     * Ключи других аккаунтов — источники для копирования.
     * accountId — куда копируем: его собственные ключи из выдачи исключаются,
     * копия в тот же аккаунт всё равно упёрлась бы в конфликт имён.
     */
    templates(accountId: string, query: string): Promise<KeywordTemplate[]>

    /* Варианты ответов шагов 2 и 3. Каждая ручка возвращает весь блок,
       поэтому воронку после правки перезапрашивать не нужно. */
    addReply(accountId: string, kind: ReplyKind, text: string): Promise<ReplyVariants>
    updateReply(
      accountId: string,
      kind: ReplyKind,
      variantId: string,
      text: string,
    ): Promise<ReplyVariants>
    deleteReply(accountId: string, kind: ReplyKind, variantId: string): Promise<ReplyVariants>
  }
  stats: {
    overview(query: OverviewQuery): Promise<Overview>
    /**
     * Меню «ГРУППА ▾». Отдельной ручкой, потому что при выбранной группе
     * ответ обзора содержит только её, а список нужен целиком.
     * Счётчики зависят от тумблера «+ архив», поэтому он в параметрах.
     */
    groupMenu(query: { includeArchived: boolean }): Promise<GroupMenu>
  }
}
