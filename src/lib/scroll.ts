/**
 * Прокручивает наверх рабочую область приложения.
 * Скроллится <main>, а не окно: body зафиксирован.
 */
export function scrollMainToTop(): void {
  const main = document.querySelector('[data-scroll-root]')
  main?.scrollTo({ top: 0, behavior: 'smooth' })
}
