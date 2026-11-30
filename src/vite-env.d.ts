/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'true' — фронт работает на моках, без бэкенда. */
  readonly VITE_USE_MOCK?: string
  /** База для запросов к API, по умолчанию /api. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
