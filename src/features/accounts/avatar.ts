import type { CSSProperties } from 'react'
import type { Account } from '@/types'

const PALETTE = [
  'linear-gradient(135deg,#c86dd7,#3023ae)',
  'linear-gradient(135deg,#f7b267,#a23b72)',
  'linear-gradient(135deg,#7ee8fa,#2e5bff)',
  'linear-gradient(135deg,#b8f2a0,#2b7a3d)',
  'linear-gradient(135deg,#ffd166,#ef476f)',
  'linear-gradient(135deg,#a0c4ff,#6a4c93)',
]

/**
 * Аватар аккаунта: фото из Instagram, а если его нет — цветная заглушка,
 * одна и та же для аккаунта, чтобы его можно было узнавать по пятну.
 */
export function avatarStyle(account: Account): CSSProperties {
  if (account.photoUrl) return { backgroundImage: `url(${account.photoUrl})` }

  const hash = [...account.id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return { backgroundImage: PALETTE[hash % PALETTE.length] }
}

/** Что писать как имя: отображаемое имя, иначе ник. */
export const displayName = (account: Account): string => account.viewName ?? account.handle
