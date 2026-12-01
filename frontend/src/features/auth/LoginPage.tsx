
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Store,
} from 'lucide-react'

import { apiErrorMessage } from '../../lib/api'
import {
  homePathForRole,
  isRoleSlug,
} from '../../lib/permissions'
import { Button } from '../../components/ui/Button'
import { useAuth } from './AuthContext'

const currentYear = new Date().getFullYear()

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    const role = isRoleSlug(user.role?.slug)
      ? user.role.slug
      : null

    return (
      <Navigate
        to={homePathForRole(role)}
        replace
      />
    )
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (submitting) return

    const cleanIdentifier = identifier.trim()

    if (!cleanIdentifier || !password) {
      setError('Email/username dan password wajib diisi.')
      return
    }

    setError(null)
    setSubmitting(true)

    try {
      const loggedInUser = await login(
        cleanIdentifier,
        password
      )

      const role = isRoleSlug(loggedInUser.role?.slug)
        ? loggedInUser.role.slug
        : null

      navigate(homePathForRole(role), {
        replace: true,
      })
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">

      {/* LEFT PANEL - BRANDING */}
      <section className="
        relative flex min-h-[380px] flex-col
        justify-between overflow-hidden
        bg-gradient-to-br
        from-[#45A9C4]
        via-[#2786A0]
        to-[#174858]
        px-8 py-10 text-white
        sm:px-12 sm:py-12
        lg:min-h-screen lg:px-16 lg:py-14
      ">

        {/* Decorative Background */}
        <div className="
          pointer-events-none absolute -right-32
          -top-32 h-96 w-96 rounded-full
          border border-white/10
        " />

        <div className="
          pointer-events-none absolute -bottom-48
          -left-32 h-[500px] w-[500px]
          rounded-full border border-white/10
        " />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="
            flex h-14 w-14 items-center
            justify-center rounded-2xl
            bg-white/15 ring-1 ring-white/30
            backdrop-blur-sm
          ">
            <Store className="h-8 w-8" />
          </div>

          <div>
            <h1 className="
              text-2xl font-bold tracking-[0.12em]
            ">
              DAMASTORE
            </h1>

            <p className="
              text-xs font-medium tracking-[0.2em]
              text-white/75
            ">
              MANAGEMENT SYSTEM
            </p>
          </div>
        </div>

        {/* Main Branding Content */}
        <div className="
          relative z-10 my-12 max-w-xl
          lg:my-0
        ">
          <span className="
            inline-flex items-center rounded-full
            border border-white/30 bg-white/10
            px-4 py-2 text-xs font-bold
            tracking-widest text-white
          ">
            SMART STORE SYSTEM
          </span>

          <h2 className="
            mt-7 max-w-lg text-4xl
            font-extrabold leading-tight
            tracking-tight sm:text-5xl
          ">
            Manage Your Store.
            <br />
            Grow Your Business.
          </h2>

          <p className="
            mt-6 max-w-lg text-base
            leading-relaxed text-white/85
            sm:text-lg
          ">
            Selamat datang di DamaStore.
            Kelola inventaris, transaksi, keuangan,
            dan performa bisnis toko Anda dalam
            satu platform terintegrasi.
          </p>

          {/* Small Features */}
          <div className="
            mt-8 flex flex-wrap gap-3
          ">
            {['Inventory', 'Transactions', 'Analytics'].map(
              (item) => (
                <span
                  key={item}
                  className="
                    rounded-lg border border-white/20
                    bg-white/10 px-3 py-2
                    text-xs font-medium text-white/90
                  "
                >
                  {item}
                </span>
              )
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="
          relative z-10 border-t
          border-white/15 pt-5
        ">
          <p className="
            text-xs text-white/65
            sm:text-sm
          ">
            © {currentYear} DamaStore.
            All rights reserved.
          </p>
        </div>

      </section>

      {/* RIGHT PANEL - LOGIN */}
      <section className="
        flex min-h-[560px] items-center
        justify-center bg-white
        px-6 py-16 sm:px-12
        lg:min-h-screen lg:px-16
      ">

        <div className="w-full max-w-md">

          {/* Heading */}
          <div className="mb-10">
            <h2 className="
              text-3xl font-extrabold
              tracking-tight text-slate-800
            ">
              Sign In
            </h2>

            <p className="
              mt-3 text-sm leading-relaxed
              text-slate-400 sm:text-base
            ">
              Welcome back to{' '}
              <span className="font-semibold text-slate-500">
                DamaStore.
              </span>{' '}
              Please enter your details.
            </p>
          </div>

          {/* Login Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6"
          >

            {/* Identifier */}
            <div>
              <label
                htmlFor="identifier"
                className="sr-only"
              >
                Email atau Username
              </label>

              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="Email atau Username"
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value)
                  setError(null)
                }}
                disabled={submitting}
                className="
                  h-16 w-full rounded-2xl
                  border border-transparent
                  bg-[#F3F5F7] px-5
                  text-sm text-slate-700
                  outline-none transition-all
                  placeholder:text-slate-400
                  focus:border-[#2996B5]
                  focus:bg-white
                  focus:ring-4
                  focus:ring-[#2996B5]/10
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />
            </div>

            {/* Password */}
            <div className="relative">
              <label
                htmlFor="password"
                className="sr-only"
              >
                Password
              </label>

              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError(null)
                }}
                disabled={submitting}
                className="
                  h-16 w-full rounded-2xl
                  border border-transparent
                  bg-[#F3F5F7] px-5 pr-14
                  text-sm text-slate-700
                  outline-none transition-all
                  placeholder:text-slate-400
                  focus:border-[#2996B5]
                  focus:bg-white
                  focus:ring-4
                  focus:ring-[#2996B5]/10
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={submitting}
                aria-label={
                  showPassword
                    ? 'Sembunyikan password'
                    : 'Tampilkan password'
                }
                className="
                  absolute right-5 top-1/2
                  -translate-y-1/2
                  text-slate-400 transition-colors
                  hover:text-[#2996B5]
                  disabled:opacity-50
                "
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="
                  rounded-xl border border-red-200
                  bg-red-50 px-4 py-3
                  text-sm text-red-600
                "
              >
                {error}
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={submitting}
              className="
                flex h-16 w-full items-center
                justify-center gap-3
                rounded-2xl border-0
                bg-gradient-to-r
                from-[#299DBB] to-[#21819E]
                text-sm font-bold uppercase
                tracking-wide text-white
                shadow-lg shadow-[#2996B5]/20
                transition-all duration-200
                hover:-translate-y-0.5
                hover:shadow-xl
                hover:shadow-[#2996B5]/25
                disabled:translate-y-0
                disabled:cursor-not-allowed
                disabled:opacity-70
              "
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </Button>

          </form>

        </div>
      </section>

    </main>
  )
}
