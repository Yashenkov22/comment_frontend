import { useCallback, useEffect, useRef, useState } from 'react'
import { errorText } from '@/api'

export interface RequestState<T> {
  data: T | null
  /** Первая загрузка: данных ещё нет. */
  loading: boolean
  /** Обновление при смене фильтров: данные на экране остаются. */
  refreshing: boolean
  error: string | null
  reload: () => void
}

/**
 * Загрузка данных с отменой устаревших ответов.
 * deps — как у useEffect: при их смене запрос повторяется.
 */
export function useRequest<T>(fn: () => Promise<T>, deps: unknown[]): RequestState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(true)
  const [tick, setTick] = useState(0)
  const hasData = useRef(false)

  const reload = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let alive = true
    setPending(true)
    setError(null)

    fn()
      .then((result) => {
        if (!alive) return
        hasData.current = true
        setData(result)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setError(errorText(e))
      })
      .finally(() => {
        if (alive) setPending(false)
      })

    return () => {
      alive = false
    }
    // fn пересоздаётся на каждый рендер, поэтому ориентируемся на deps вызывающего
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return {
    data,
    loading: pending && !hasData.current,
    refreshing: pending && hasData.current,
    error,
    reload,
  }
}
