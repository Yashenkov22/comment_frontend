import { Link } from 'react-router-dom'
import s from './NotFoundPage.module.css'
import { Button } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <div className={s.box}>
      <div className={s.code}>404</div>
      <div className={s.text}>Такого раздела нет.</div>
      <Link to="/">
        <Button variant="primary">На обзор</Button>
      </Link>
    </div>
  )
}
