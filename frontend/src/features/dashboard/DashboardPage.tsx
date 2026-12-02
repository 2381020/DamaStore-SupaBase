import { useQuery } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  Boxes,
  HandCoins,
  Package,
  PackageX,
  Receipt,
  Tags,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { apiErrorMessage } from '../../lib/api'
import { isRoleSlug } from '../../lib/permissions'
import { formatCurrency, formatNumber } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/AuthContext'
import { fetchDashboard } from './api'
import type { RoleSlug } from '../../types'

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: string
  hint?: string
  tone: 'emerald' | 'sky' | 'amber' | 'red' | 'slate' | 'violet'
}

const toneClasses: Record<StatCardProps['tone'], string> = {
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  slate: 'bg-slate-100 text-slate-600',
  violet: 'bg-violet-50 text-violet-600',
}

const roleIntro: Record<RoleSlug, string> = {
  owner: 'Ringkasan performa bisnis DamaStore.',
  admin: 'Ringkasan operasional toko hari ini.',
  cashier: 'Ringkasan aktivitas kasir Anda.',
}

function StatCard({ icon: Icon, label, value, hint, tone }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const role: RoleSlug | null = isRoleSlug(user?.role?.slug) ? user.role.slug : null

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  })

  const lowStockProducts = data?.low_stock_products
  const chartData = (lowStockProducts ?? []).map((product) => ({
    name: product.name.length > 16 ? `${product.name.slice(0, 16)}…` : product.name,
    Stok: product.stock_quantity,
    Minimum: product.minimum_stock,
  }))

  const isManagement = role === 'owner' || role === 'admin'

  const cards: StatCardProps[] = []

  if (data) {
    if (role === 'owner' && data.stats.today_sales !== undefined) {
      cards.push({
        icon: Receipt,
        label: 'Penjualan Hari Ini',
        value: formatCurrency(data.stats.today_sales),
        hint: `${formatNumber(data.stats.today_transactions ?? 0)} transaksi hari ini`,
        tone: 'emerald',
      })

      if (data.stats.month_sales !== undefined) {
        cards.push({
          icon: TrendingUp,
          label: 'Penjualan Bulan Ini',
          value: formatCurrency(data.stats.month_sales),
          hint: 'Akumulasi penjualan bulan berjalan',
          tone: 'sky',
        })
      }

      if (data.stats.outstanding_debts !== undefined) {
        cards.push({
          icon: HandCoins,
          label: 'Piutang Belum Tertagih',
          value: formatCurrency(data.stats.outstanding_debts),
          hint: 'Total sisa piutang pelanggan',
          tone: 'violet',
        })
      }
    }

    cards.push({
      icon: Package,
      label: 'Total Produk Aktif',
      value: formatNumber(data.stats.total_products),
      hint: 'Produk aktif yang terdaftar',
      tone: 'amber',
    })

    if (data.stats.inventory_value !== undefined) {
      cards.push({
        icon: Wallet,
        label: 'Nilai Inventori',
        value: formatCurrency(data.stats.inventory_value),
        hint: 'Harga beli × stok',
        tone: 'sky',
      })
    }

    if (data.stats.total_categories !== undefined) {
      cards.push({
        icon: Tags,
        label: 'Kategori Aktif',
        value: formatNumber(data.stats.total_categories),
        tone: 'violet',
      })
    }

    if (data.stats.total_suppliers !== undefined) {
      cards.push({
        icon: Truck,
        label: 'Supplier Aktif',
        value: formatNumber(data.stats.total_suppliers),
        tone: 'slate',
      })
    }

    if (isManagement) {
      cards.push(
        {
          icon: AlertTriangle,
          label: 'Stok Menipis',
          value: formatNumber(data.stats.low_stock_products),
          hint: 'Stok ≤ batas minimum',
          tone: 'amber',
        },
        {
          icon: PackageX,
          label: 'Stok Habis',
          value: formatNumber(data.stats.out_of_stock_products),
          hint: 'Perlu segera restock',
          tone: 'red',
        },
      )
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          {role ? roleIntro[role] : 'Ringkasan toko.'} Selamat datang, {user?.name}.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          <Spinner /> Memuat ringkasan…
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {apiErrorMessage(error)}
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </div>

          {lowStockProducts !== undefined && (
            <div className="grid gap-6 xl:grid-cols-5">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-3">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-800">Produk Stok Menipis</h2>
                    <p className="text-xs text-slate-500">5 produk dengan stok terendah</p>
                  </div>
                  <Link
                    to="/products?low_stock=1"
                    className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                  >
                    Lihat semua
                  </Link>
                </div>

                {lowStockProducts.length === 0 ? (
                  <EmptyState
                    icon={<Boxes className="h-8 w-8" />}
                    title="Semua stok aman"
                    description="Tidak ada produk yang berada di bawah batas minimum."
                  />
                ) : (
                  <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
                    <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-2.5 font-semibold">Produk</th>
                          <th className="px-5 py-2.5 font-semibold">Stok</th>
                          <th className="px-5 py-2.5 font-semibold">Minimum</th>
                          <th className="px-5 py-2.5 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lowStockProducts.map((product) => (
                          <tr key={product.id} className="hover:bg-slate-50/60">
                            <td data-label="Produk" className="px-5 py-3">
                              <p className="font-medium text-slate-800">{product.name}</p>
                              <p className="text-xs text-slate-500">{product.sku}</p>
                            </td>
                            <td data-label="Stok" className="px-5 py-3 font-semibold text-slate-700">
                              {formatNumber(product.stock_quantity)} {product.unit}
                            </td>
                            <td data-label="Minimum" className="px-5 py-3 text-slate-600">
                              {formatNumber(product.minimum_stock)}
                            </td>
                            <td data-label="Status" className="px-5 py-3">
                              {product.stock_quantity <= 0 ? (
                                <Badge tone="danger">Habis</Badge>
                              ) : (
                                <Badge tone="warning">Menipis</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
                <h2 className="text-sm font-semibold text-slate-800">Stok vs Minimum</h2>
                <p className="text-xs text-slate-500">Perbandingan untuk produk stok menipis</p>

                {chartData.length === 0 ? (
                  <div className="mt-6 flex h-56 items-center justify-center text-sm text-slate-400">
                    Belum ada data untuk ditampilkan.
                  </div>
                ) : (
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          interval={0}
                          angle={-12}
                          textAnchor="end"
                          height={50}
                        />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            borderColor: '#e2e8f0',
                            fontSize: 12,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Stok" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Minimum" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
