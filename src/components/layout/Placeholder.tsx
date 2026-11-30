import s from './Placeholder.module.css'

/** Раздел ещё не реализован: перечисляем, что здесь будет. */
export function Placeholder({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={s.box}>
      <div className={s.title}>{title}</div>
      Экран ещё не собран. По макету здесь будет:
      <ul className={s.list}>
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <div className={s.note}>
        Разметка-референс лежит в design-reference/ — она взята за основу этого фронта.
      </div>
    </div>
  )
}
