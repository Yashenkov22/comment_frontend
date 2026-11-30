import { useContext } from 'react'
import { AuthContext } from './context'
import type { AuthValue } from './context'

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth вне AuthProvider')
  return ctx
}
