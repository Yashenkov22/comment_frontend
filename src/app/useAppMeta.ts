import { useContext } from 'react'
import { AppMetaContext } from './appMetaContext'
import type { AppMetaValue } from './appMetaContext'

export function useAppMeta(): AppMetaValue {
  const ctx = useContext(AppMetaContext)
  if (!ctx) throw new Error('useAppMeta вне AppMetaProvider')
  return ctx
}
