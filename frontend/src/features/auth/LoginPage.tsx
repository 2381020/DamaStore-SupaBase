import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Store,
  TrendingUp,
} from "lucide-react";

import { apiErrorMessage } from "../../lib/api";
import { homePathForRole, isRoleSlug } from "../../lib/permissions";
import { Button } from "../../components/ui/Button";
import { useAuth } from "./AuthContext";

const highlights = [
  {
    icon: Boxes,
    title: "Inventaris Terpusat",
    text: "Pantau stok dan produk dalam satu tempat.",
  },
  {
    icon: TrendingUp,
    title: "Analisis Bisnis",
    text: "Pahami produk terlaris dan performa toko.",
  },
  {
    icon: ShieldCheck,
    title: "Akses Berbasis Peran",
    text: "Owner, admin, dan kasir dengan hak akses terpisah.",
  },
];

const currentYear = new Date().getFullYear();

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    const role = isRoleSlug(user.role?.slug) ? user.role.slug : null;

    return <Navigate to={homePathForRole(role)} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    const cleanIdentifier = identifier.trim();

    if (!cleanIdentifier || !password) {
      setError("Email/username dan password wajib diisi.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const loggedInUser = await login(cleanIdentifier, password);

      const role = isRoleSlug(loggedInUser.role?.slug)
        ? loggedInUser.role.slug
        : null;

      navigate(homePathForRole(role), {
        replace: true,
      });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      className="
      min-h-screen
      bg-gradient-to-br
      from-emerald-700
      via-emerald-800
      to-slate-900
      lg:grid lg:grid-cols-2
      lg:bg-white
    "
    >
      {/* LEFT PANEL - BRANDING */}
      <section
        className="
        relative overflow-hidden
        px-[21px] pt-6 pb-0
        text-white

        lg:order-1
        lg:flex lg:flex-col
        lg:justify-between
        lg:px-16 lg:py-14
        lg:bg-gradient-to-br
        lg:from-emerald-700
        lg:via-emerald-800
        lg:to-slate-900
      "
      >
        {/* Decorative Background */}
        <div
          className="
          pointer-events-none absolute
          -right-32 -top-32
          hidden h-96 w-96
          rounded-full border border-white/10
          lg:block
        "
        />

        <div
          className="
          pointer-events-none absolute
          -bottom-48 -left-32
          hidden h-[500px] w-[500px]
          rounded-full border border-white/10
          lg:block
        "
        />

        {/* Logo */}
        <div
          className="
          relative z-10
          flex items-center justify-center gap-3
          lg:justify-start lg:gap-4
        "
        >
          <div
            className="
            flex h-14 w-14 shrink-0
            items-center justify-center
            rounded-2xl
            bg-white/15
            ring-1 ring-white/30
            backdrop-blur-sm
          "
          >
            <Store className="h-8 w-8" />
          </div>

          <div>
            <h1
              className="
              text-xl font-bold
              tracking-[0.12em]
              sm:text-2xl
            "
            >
              DAMASTORE
            </h1>

            <p
              className="
              text-[10px] font-medium
              tracking-[0.2em]
              text-emerald-200/80
              sm:text-xs
            "
            >
              MANAGEMENT SYSTEM
            </p>
          </div>
        </div>

        {/* Main Branding */}
        <div
          className="
          relative z-10
          mx-auto mt-4
          w-full max-w-xl
          text-center

          lg:mx-0 lg:my-12
          lg:mt-0 lg:text-left
        "
        >
          {/* Badge */}
          <span
            className="
            inline-flex h-[34px]
            items-center justify-center
            rounded-full
            border border-white/30
            bg-white/10
            px-4
            text-[11px] font-bold
            tracking-widest
            text-white
            sm:text-xs
          "
          >
            SMART STORE SYSTEM
          </span>

          {/* Main Heading */}
          <h2
            className="
            mx-auto mt-3
            max-w-[300px]
            text-[23px] font-extrabold
            leading-[1.12]
            tracking-tight

            sm:text-3xl

            lg:mx-0 lg:mt-7
            lg:max-w-lg lg:text-5xl
            lg:leading-tight
          "
          >
            Manage Your Store.
            <br />
            Grow Your Business.
          </h2>

          {/* Description */}
          <p
            className="
                  mx-auto mt-3
                  max-w-[350px]
                  text-[12px]
                  leading-[19px]
                  text-emerald-100/85

                  sm:text-sm

                  lg:mx-0 lg:mt-6
                  lg:max-w-lg lg:text-lg
                  lg:leading-relaxed
                "
          >
            Selamat datang di DamaStore. Kelola inventaris, transaksi, keuangan,
            dan performa bisnis toko Anda dalam satu platform terintegrasi.
          </p>

          {/* Highlights - Desktop Only */}
          <ul className="mt-8 hidden space-y-5 lg:block">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <li key={item.title} className="flex items-start gap-3">
                  <div
                    className="
                    mt-0.5 flex h-10 w-10
                    shrink-0 items-center justify-center
                    rounded-xl bg-white/10
                    ring-1 ring-white/20
                  "
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>

                    <p className="mt-1 text-sm text-emerald-100/70">
                      {item.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Footer Desktop */}
        <div
          className="
          relative z-10 hidden
          border-t border-white/15
          pt-5 lg:block
        "
        >
          <p className="text-xs text-emerald-200/60 sm:text-sm">
            © {currentYear} DamaStore. All rights reserved.
          </p>
        </div>
      </section>

      {/* RIGHT PANEL - LOGIN */}
      <section
        className="
        relative
        px-[21px] pt-5 pb-10

        lg:order-2
        lg:flex lg:min-h-screen
        lg:items-center lg:justify-center
        lg:bg-white
        lg:px-16 lg:py-16
      "
      >
        <div className="mx-auto w-full max-w-md">
          {/* Heading */}
          <div
            className="
            mb-7 text-center
            lg:mb-10 lg:text-left
          "
          >
            <h2
              className="
              text-[30px] font-extrabold
              leading-tight tracking-tight
              text-white
              lg:text-slate-800
            "
            >
              Sign In
            </h2>

            <p
              className="
              mt-3 hidden
              text-sm leading-relaxed
              text-slate-400
              sm:text-base lg:block
            "
            >
              Welcome back to{" "}
              <span className="font-semibold text-slate-500">DamaStore.</span>{" "}
              Please enter your details.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-7">
            {/* Username */}
            <div className="relative">
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder=" "
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setError(null);
                }}
                disabled={submitting}
                required
                aria-invalid={Boolean(error)}
                className="
                  peer h-16 w-full
                  rounded-2xl
                  border border-transparent
                  bg-slate-100
                  px-5 pt-6 pb-2
                  text-sm text-slate-700
                  outline-none
                  transition-all duration-200

                  focus:border-emerald-600
                  focus:bg-white
                  focus:ring-4
                  focus:ring-emerald-600/10

                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />

              <label
                htmlFor="identifier"
                className="
                  pointer-events-none
                  absolute left-5 top-2
                  text-xs font-medium
                  text-emerald-700
                  transition-all duration-200

                  peer-placeholder-shown:top-1/2
                  peer-placeholder-shown:-translate-y-1/2
                  peer-placeholder-shown:text-sm
                  peer-placeholder-shown:font-normal
                  peer-placeholder-shown:text-slate-400

                  peer-focus:top-2
                  peer-focus:translate-y-0
                  peer-focus:text-xs
                  peer-focus:font-medium
                  peer-focus:text-emerald-600
                "
              >
                Email atau Username
              </label>
            </div>

            {/* Password */}
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder=" "
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
                disabled={submitting}
                required
                aria-invalid={Boolean(error)}
                className="
                  peer h-16 w-full
                  rounded-2xl
                  border border-transparent
                  bg-slate-100
                  px-5 pr-14 pt-6 pb-2
                  text-sm text-slate-700
                  outline-none
                  transition-all duration-200

                  focus:border-emerald-600
                  focus:bg-white
                  focus:ring-4
                  focus:ring-emerald-600/10

                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />

              <label
                htmlFor="password"
                className="
                  pointer-events-none
                  absolute left-5 top-2
                  text-xs font-medium
                  text-emerald-700
                  transition-all duration-200

                  peer-placeholder-shown:top-1/2
                  peer-placeholder-shown:-translate-y-1/2
                  peer-placeholder-shown:text-sm
                  peer-placeholder-shown:font-normal
                  peer-placeholder-shown:text-slate-400

                  peer-focus:top-2
                  peer-focus:translate-y-0
                  peer-focus:text-xs
                  peer-focus:font-medium
                  peer-focus:text-emerald-600
                "
              >
                Password
              </label>

              {/* Show / Hide Password */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={submitting}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="
                  absolute right-5 top-1/2
                  -translate-y-1/2
                  text-slate-400
                  transition-colors
                  hover:text-emerald-600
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
                  rounded-xl
                  border border-red-200
                  bg-red-50
                  px-4 py-3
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
                flex h-[65px] w-full
                items-center justify-center
                gap-3 rounded-2xl
                border-0

                bg-gradient-to-r
                from-emerald-600
                to-emerald-700

                text-sm font-bold uppercase
                tracking-wide text-white

                shadow-lg shadow-emerald-700/20

                /* Glow khusus mobile */
                [box-shadow:0_0_10px_rgba(52,211,153,0.18),0_0_20px_rgba(16,185,129,0.08)]

                /* Kembali ke efek awal pada desktop */
                lg:shadow-lg
                lg:shadow-emerald-700/20

                transition-all duration-200

                hover:-translate-y-0.5
                hover:shadow-xl
                hover:shadow-emerald-700/25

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
  );
}
