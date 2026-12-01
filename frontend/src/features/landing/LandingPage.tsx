import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Check,
  HandCoins,
  Package,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { homePathForRole, isRoleSlug } from '../../lib/permissions'
import { StorePreview } from './StorePreview'

interface Feature {
  number: string
  title: string
  description: string
  icon: LucideIcon
}

const features: Feature[] = [
  {
    number: '01',
    title: 'Stok yang bisa dicek tanpa bertanya.',
    description:
      'Kelola barang, kategori, pemasok, dan ketersediaan stok. Riwayat keluar-masuk tercatat otomatis saat terjadi penjualan atau pembelian.',
    icon: Package,
  },
  {
    number: '02',
    title: 'Kasir yang tidak menahan antrean.',
    description:
      'Cari barang, masukkan jumlah, pilih pembayaran, lalu cetak struk. Alurnya singkat dan tetap jelas.',
    icon: ShoppingCart,
  },
  {
    number: '03',
    title: 'Laporan mingguan dan bulanan.',
    description:
      'Lihat penjualan, pembelian, dan produk terlaris dalam satu tampilan yang mudah dibaca.',
    icon: BarChart3,
  },
  {
    number: '04',
    title: 'Pembelian yang terarah.',
    description:
      'Catat barang masuk dan perbarui stok dalam satu langkah, tanpa entri ganda.',
    icon: Boxes,
  },
  {
    number: '05',
    title: 'Utang piutang tetap terlihat.',
    description:
      'Pantau sisa tagihan pelanggan dan status pembayaran tanpa buku catatan terpisah.',
    icon: HandCoins,
  },
  {
    number: '06',
    title: 'Akses sesuai peran.',
    description:
      'Owner melihat ringkasan, admin mengelola stok, kasir melayani transaksi. Menu dan izin mengikuti pekerjaan.',
    icon: ShieldCheck,
  },
]

const roles = [
  {
    number: '01',
    title: 'Owner',
    summary: 'Membaca arah toko.',
    detail: 'Dashboard, laporan mingguan dan bulanan, serta utang piutang pelanggan.',
  },
  {
    number: '02',
    title: 'Admin',
    summary: 'Menjaga barang tetap siap.',
    detail: 'Data stok barang, ketersediaan stok, dan pencatatan pembelian.',
  },
  {
    number: '03',
    title: 'Kasir',
    summary: 'Melayani tanpa jeda.',
    detail: 'Transaksi penjualan, cetak struk pembayaran, dan riwayat transaksi.',
  },
]

export function LandingPage() {
  const { user } = useAuth()
  const role = isRoleSlug(user?.role?.slug) ? user.role.slug : null
  const appHref = role ? homePathForRole(role) : '/login'
  const appLabel = role ? 'Buka dashboard' : 'Masuk ke aplikasi'

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
      >
        Lewati ke konten
      </a>

      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:py-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-accent font-display text-sm font-semibold text-white">
            D
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">DamaStore</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          <a href="#fitur" className="text-sm text-muted transition-colors hover:text-ink">
            Fitur
          </a>
          <a href="#cara-kerja" className="text-sm text-muted transition-colors hover:text-ink">
            Cara kerja
          </a>
          <a href="#studi-kasus" className="text-sm text-muted transition-colors hover:text-ink">
            Studi kasus
          </a>
        </nav>

        <Link
          to={appHref}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {appLabel}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </header>

      <main id="main">
        <section className="overflow-hidden">
          <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:pb-28 lg:pt-16">
            <div className="grid items-center gap-16 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
                  Sistem manajemen toko
                </p>
                <h1 className="mt-5 max-w-3xl font-display text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
                  Stok rapi. Kasir cepat. Laporan jujur.
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                  DamaStore menyatukan stok barang, penjualan, pembelian, dan utang piutang
                  pelanggan dalam satu alur kerja yang mudah dipakai tim toko.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <a
                    href="#fitur"
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    Lihat fitur
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <Link
                    to={appHref}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-line decoration-1 underline-offset-4 transition-colors hover:decoration-accent"
                  >
                    {appLabel}
                  </Link>
                </div>

                <p className="mt-12 max-w-md text-sm leading-relaxed text-muted">
                  Owner, admin, dan kasir bekerja dari data yang sama. Tidak perlu rekap ulang
                  saat toko tutup.
                </p>
              </div>

              <div className="lg:col-span-5">
                <StorePreview />
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="scroll-mt-10">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">Fitur</p>
                <h2 className="mt-4 max-w-2xl font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl lg:text-5xl">
                  Fitur yang mengikuti pekerjaan harian.
                </h2>
              </div>
              <div className="lg:col-span-5 lg:pt-10">
                <p className="max-w-md text-sm leading-relaxed text-muted sm:text-base">
                  Setiap peran melihat hanya yang perlu. Tidak ada istilah rumit, tidak ada data
                  ganda, dan tidak ada menu yang jarang dipakai.
                </p>
              </div>
            </div>

            <div className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon

                return (
                  <article key={feature.number}>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-medium tracking-[0.18em] text-muted">
                        {feature.number}
                      </span>
                      <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-semibold leading-snug tracking-tight">
                      {feature.title}
                    </h3>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
                      {feature.description}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="scroll-mt-10 bg-ink text-paper">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-4">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/50">
                  Cara kerja
                </p>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
                  Tiga peran. Satu sumber data.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
                  Pembagian kerja yang jelas membuat setiap orang bisa fokus pada tugasnya.
                </p>
              </div>

              <div className="grid gap-10 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3 lg:gap-8">
                {roles.map((roleItem) => (
                  <div key={roleItem.number}>
                    <p className="font-display text-2xl font-semibold text-white/30">
                      {roleItem.number}
                    </p>
                    <h3 className="mt-5 font-display text-xl font-semibold">{roleItem.title}</h3>
                    <p className="mt-1 text-sm font-medium text-white/80">{roleItem.summary}</p>
                    <p className="mt-3 text-sm leading-relaxed text-white/55">{roleItem.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="studi-kasus" className="scroll-mt-10">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
                  Studi kasus singkat
                </p>
                <h2 className="mt-4 max-w-md font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
                  Dari catatan terpisah ke satu alur.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
                  Ilustrasi alur untuk toko dengan dua kasir dan satu pemilik. Fokusnya sederhana:
                  mengurangi rekap manual di akhir hari.
                </p>
              </div>

              <div className="grid gap-10 sm:grid-cols-2 lg:col-span-7">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
                    Sebelum
                  </p>
                  <ul className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
                    <li>Stok dicatat di buku, penjualan di kasir, tagihan pelanggan di chat.</li>
                    <li>Barang masuk dan keluar harus direkap ulang.</li>
                    <li>Pemilik baru tahu kondisi toko saat tutup.</li>
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">
                    Dengan DamaStore
                  </p>
                  <ul className="mt-5 space-y-4 text-sm leading-relaxed text-ink">
                    <li className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      Stok ikut berubah saat transaksi atau pembelian dicatat.
                    </li>
                    <li className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      Struk tercetak dan riwayat transaksi tetap tersimpan.
                    </li>
                    <li className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      Laporan mingguan dan bulanan tersedia tanpa rekap ulang.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-accent text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-16 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-20">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/65">
                Mulai dari transaksi pertama
              </p>
              <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl lg:text-5xl">
                Rapikan toko hari ini.
              </h2>
            </div>
            <div className="shrink-0">
              <Link
                to={appHref}
                className="inline-flex items-center gap-2 rounded-lg bg-paper px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {appLabel}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-white/65">
                Masuk dengan akun toko Anda. Stok, penjualan, dan laporan langsung terlihat.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-7xl px-5 pb-10 pt-16 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link to="/" className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-md bg-accent font-display text-xs font-semibold text-white">
                D
              </span>
              <span className="font-display text-base font-semibold tracking-tight">DamaStore</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Sistem manajemen toko untuk owner, admin, dan kasir.
            </p>
          </div>

          <div className="lg:col-span-4 lg:col-start-7">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Navigasi</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#fitur" className="text-ink/80 transition-colors hover:text-accent">
                  Fitur
                </a>
              </li>
              <li>
                <a href="#cara-kerja" className="text-ink/80 transition-colors hover:text-accent">
                  Cara kerja
                </a>
              </li>
              <li>
                <a href="#studi-kasus" className="text-ink/80 transition-colors hover:text-accent">
                  Studi kasus
                </a>
              </li>
              <li>
                <Link to={appHref} className="text-ink/80 transition-colors hover:text-accent">
                  {appLabel}
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Kontak</p>
            <a
              href="mailto:halo@damastore.id"
              className="mt-4 inline-block text-sm text-ink/80 transition-colors hover:text-accent"
            >
              halo@damastore.id
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 DamaStore. Semua hak dilindungi.</p>
          <p>Dibuat untuk toko yang ingin bekerja lebih tenang.</p>
        </div>
      </footer>
    </div>
  )
}
