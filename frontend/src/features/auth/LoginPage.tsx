import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Boxes, Loader2, ShieldCheck, Store, TrendingUp } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { homePathForRole, isRoleSlug } from '../../lib/permissions'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useAuth } from './AuthContext'

const highlights = [
  { icon: Boxes, title: 'Inventaris Terpusat', text: 'Pantau stok dan produk dalam satu tempat.' },
  { icon: TrendingUp, title: 'Analisis Bisnis', text: 'Pahami produk terlaris dan performa toko.' },
  { icon: ShieldCheck, title: 'Akses Berbasis Peran', text: 'Owner, admin, dan kasir dengan hak akses terpisah.' },
]

const currentYear = new Date().getFullYear()

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    const role = isRoleSlug(user.role?.slug) ? user.role.slug : null
    return <Navigate to={homePathForRole(role)} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const loggedInUser = await login(identifier, password)
      const role = isRoleSlug(loggedInUser.role?.slug) ? loggedInUser.role.slug : null
      navigate(homePathForRole(role), { replace: true })
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-emerald-100">DAMASTORE</p>
            <p className="text-xs text-emerald-200/80">Manajemen Toko</p>
          </div>
        </div>

        <div className="max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Kelola toko Anda secara terintegrasi dan berbasis data.
          </h1>
          <p className="mt-4 text-emerald-100/80">
            Inventaris, transaksi, keuangan, pelanggan, dan analisis bisnis dalam satu platform.
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-sm text-emerald-100/70">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-emerald-200/60">
          © {currentYear} DamaStore
        </p>
      </div>

      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2 text-emerald-700">
              <Store className="h-6 w-6" />
              <span className="text-lg font-bold">DamaStore</span>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Masuk ke akun Anda</h2>
          <p className="mt-1 text-sm text-slate-500">
            Gunakan email atau username beserta password Anda.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label="Email atau Username"
              name="identifier"
              autoComplete="username"
              required
              placeholder="owner@damastore.test"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />

            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Memproses…' : 'Masuk'}
            </Button>
          </form>

          <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-500">
            <p className="font-medium text-slate-600">Akun demo (password: password)</p>
            <p className="mt-1">owner · admin · kasir</p>
          </div>
        </div>
      </div>
    </div>
  )
}
