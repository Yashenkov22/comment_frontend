import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import s from './LoginPage.module.css'
import { Button, Card, Input, Spinner, StatusDot } from '@/components/ui'
import { useAuth } from '@/auth/useAuth'
import { errorText, USE_MOCK } from '@/api'
import { DEMO_CREDENTIALS } from '@/api/mock/adapter'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ login: '', password: '' })
  const [peek, setPeek] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const canSubmit = form.login.trim().length > 0 && form.password.length > 0 && !pending

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setPending(true)
    setError(null)
    try {
      await login({ login: form.login.trim(), password: form.password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorText(err))
      setForm((f) => ({ ...f, password: '' }))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={s.screen}>
      <div className={s.box}>
        <div className={s.brand}>
          <span className={s.logo}>
            ADMIN<b>·ab</b>
          </span>
          <span className={s.tagline}>автоответчик по ключевым словам</span>
        </div>

        <Card className={s.card}>
          <h1 className={s.title}>Вход</h1>
          <p className={s.sub}>Доступ только для операторов панели.</p>

          <form className={s.form} onSubmit={submit} noValidate>
            <Input
              label="Логин"
              name="login"
              autoComplete="username"
              autoFocus
              autoCapitalize="off"
              spellCheck={false}
              size="lg"
              value={form.login}
              disabled={pending}
              onChange={(e) => setForm((f) => ({ ...f, login: e.target.value }))}
            />

            <div className={s.pwdWrap}>
              <Input
                label="Пароль"
                name="password"
                type={peek ? 'text' : 'password'}
                autoComplete="current-password"
                size="lg"
                value={form.password}
                disabled={pending}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
              <button
                type="button"
                className={s.peek}
                onClick={() => setPeek((v) => !v)}
                aria-label={peek ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {peek ? 'скрыть' : 'показать'}
              </button>
            </div>

            {error && (
              <div className={s.alert} role="alert">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              className={s.submit}
              disabled={!canSubmit}
            >
              {pending ? <Spinner /> : null}
              {pending ? 'Проверяем…' : 'Войти'}
            </Button>
          </form>

          {USE_MOCK && (
            <div className={s.demo}>
              Бэкенда пока нет, вход работает на моке:{' '}
              <code>{DEMO_CREDENTIALS.login}</code> / <code>{DEMO_CREDENTIALS.password}</code>.{' '}
              <button
                type="button"
                onClick={() =>
                  setForm({
                    login: DEMO_CREDENTIALS.login,
                    password: DEMO_CREDENTIALS.password,
                  })
                }
              >
                подставить
              </button>
            </div>
          )}
        </Card>

        <div className={s.foot}>
          <StatusDot tone={USE_MOCK ? 'warning' : 'ok'} glow />
          {USE_MOCK ? 'mock data · бэкенд не подключён' : 'вход через бэкенд'}
        </div>
      </div>
    </div>
  )
}
