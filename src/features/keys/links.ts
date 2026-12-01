/** Столько влезает в колонку базы. */
export const LINK_LIMIT = 2048

/**
 * Проверка ссылки до отправки. Те же правила, что на бэкенде: адрес уходит
 * людям в директ, поэтому только http и https.
 * Возвращает текст ошибки или null, если всё в порядке.
 */
export function validateLink(value: string): string | null {
  const link = value.trim()
  if (!link) return null // пусто — это «ссылки нет», а не ошибка

  if (link.length > LINK_LIMIT) return `Ссылка длиннее ${LINK_LIMIT} символов`

  let url: URL
  try {
    url = new URL(link)
  } catch {
    return 'Не похоже на ссылку: нужен полный адрес с http:// или https://'
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return 'Допустимы только http и https'
  }

  return null
}

/** Пустая строка и строка из пробелов — это null, а не «пустая ссылка». */
export const toLinkValue = (value: string): string | null => value.trim() || null
