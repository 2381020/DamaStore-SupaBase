import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ShoppingBasket,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency, formatNumber } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { fetchReport } from './api'

type Period = 'weekly' | 'monthly'

const today = new Date().toISOString().slice(0, 10)

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>('weekly')
  const [date, setDate] = useState(today)

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ['reports', period, date],
    queryFn: () => fetchReport({ period, date }),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Mingguan dan Bulanan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan penjualan, pembelian, dan produk terlaris berdasarkan periode.
          </p>
        </div>
        <div className="max-w-[200px]">
          <Input
            label="Tanggal acuan"
            name="report-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
        <Button
          variant={period === 'weekly' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setPeriod('weekly')}
        >
          Mingguan
        </Button>
        <Button
          variant={period === 'monthly' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setPeriod('monthly')}
        >
          Bulanan
        </Button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          <Spinner /> Memuat laporan…
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {apiErrorMessage(error)}
        </div>
      )}

      {data && (
        <>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4" />
            Periode: <span className="font-medium text-slate-700">{data.range.label}</span>
            {isFetching && <Spinner />}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={Wallet}
              tone="emerald"
              label="Total Penjualan"
              value={formatCurrency(data.sales.total_revenue)}
              hint={`${formatNumber(data.sales.transactions)} transaksi`}
            />
            <SummaryCard
              icon={ArrowUpRight}
              tone="sky"
              label="Rata-rata Transaksi"
              value={formatCurrency(data.sales.average_transaction)}
              hint="Nilai rata-rata per transaksi"
            />
            <SummaryCard
              icon={TrendingUp}
              tone="violet"
              label="Barang Terjual"
              value={`${formatNumber(data.sales.items_sold)} item`}
              hint="Total kuantitas terjual"
            />
            <SummaryCard
              icon={ShoppingBasket}
              tone="amber"
              label="Total Pembelian"
              value={formatCurrency(data.purchases.total_spent)}
              hint={`${formatNumber(data.purchases.purchases_count)} pembelian`}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-800">Penjualan Harian</h2>
                  <p className="text-xs text-slate-500">Pendapatan per hari dalam periode ini</p>
                </div>
                <BarChart3 className="h-5 w-5 text-emerald-500" />
              </div>

              {data.daily.length === 0 ? (
                <EmptyState
                  icon={<BarChart3 className="h-8 w-8" />}
                  title="Belum ada data"
                  description="Belum ada transaksi pada periode ini."
                />
              ) : (
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        tickFormatter={(value: number) => `${Math.round(value / 1000)}k`}
                      />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 12 }}
                      />
                      <Bar dataKey="revenue" name="Penjualan" fill="#059669" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-800">Produk Terlaris</h2>
                <p className="text-xs text-slate-500">Berdasarkan kuantitas terjual</p>
              </div>

              {data.top_products.length === 0 ? (
                <EmptyState
                  icon={<TrendingUp className="h-8 w-8" />}
                  title="Belum ada penjualan"
                  description="Produk terlaris akan muncul setelah ada transaksi."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.top_products.map((product, index) => (
                    <li key={product.product_name} className="flex items-center gap-3 px-5 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">
                          {product.product_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatNumber(product.quantity)} terjual
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-slate-700">
                        {formatCurrency(product.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

interface SummaryCardProps {
  icon: typeof Wallet
  tone: 'emerald' | 'sky' | 'violet' | 'amber'
  label: string
  value: string
  hint: string
}

const toneClasses: Record<SummaryCardProps['tone'], string> = {
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  violet: 'bg-violet-50 text-violet-600',
  amber: 'bg-amber-50 text-amber-600',
}

function SummaryCard({ icon: Icon, tone, label, value, hint }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  )
}
