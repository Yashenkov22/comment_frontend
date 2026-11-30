import type { Api } from './contract'
import { httpApi } from './http'
import { mockApi } from './mock/adapter'

/**
 * Полностью моковый режим для работы без бэкенда: VITE_USE_MOCK=true.
 * По умолчанию выключен — вход и «Обзор» ходят в реальный API.
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * Все разделы ходят в бэкенд. Раньше здесь собирался объект по частям —
 * часть разделов из httpApi, часть из мока, — и дважды случалось одно и то же:
 * ручка появлялась на сервере, а строку забывали переключить, и экран молча
 * продолжал рисовать моковые данные. Поэтому выбор только целиком.
 *
 * Если следующий раздел снова будет опережать бэкенд, подменяйте его
 * точечно и явно: { ...httpApi, journal: mockApi.journal }.
 */
export const api: Api = USE_MOCK ? mockApi : httpApi

/** Для индикатора в шапке и подписи на странице входа. */
export const SOURCE_LABEL = USE_MOCK ? 'mock data' : 'live'

export type { Api } from './contract'
export { ApiError, errorText } from './errors'
export { tokenStore } from './token'
