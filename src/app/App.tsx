import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext'
import { RequireAnonymous, RequireAuth } from '@/auth/guards'
import { AppMetaProvider } from './AppMetaProvider'
import { AppLayout } from '@/components/layout/AppLayout'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import AccountsPage from '@/pages/AccountsPage'
import GroupsPage from '@/pages/GroupsPage'
import LogPage from '@/pages/LogPage'
import NotFoundPage from '@/pages/NotFoundPage'

export function App() {
  return (
    <BrowserRouter
      // заранее включаем поведение v7: меньше сюрпризов при обновлении роутера
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <Routes>
          <Route element={<RequireAnonymous />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route
              element={
                <AppMetaProvider>
                  <AppLayout />
                </AppMetaProvider>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="accounts" element={<AccountsPage />} />
              <Route path="groups" element={<GroupsPage />} />
              <Route path="log" element={<LogPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
