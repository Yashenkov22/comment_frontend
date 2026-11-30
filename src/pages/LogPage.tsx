import { PageHead } from '@/components/layout/PageHead'
import { Placeholder } from '@/components/layout/Placeholder'

export default function LogPage() {
  return (
    <section>
      <PageHead
        title="Журнал"
        hint="Каждая отправка и каждый отказ. Одинаковые ошибки собраны в одну строку со счётчиком."
      />
      <Placeholder
        title="Журнал событий"
        items={[
          'таблица событий: время, аккаунт, тип события, подробности, счётчик повторов',
          'фильтры по группе и по типу: все / ошибки / отправки',
          'группировка одинаковых ошибок в одну строку',
        ]}
      />
    </section>
  )
}
