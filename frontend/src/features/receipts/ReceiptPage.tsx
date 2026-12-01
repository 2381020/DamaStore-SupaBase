import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Printer, ReceiptText } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency, formatDateTime, formatNumber } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import type { Sale } from '../../types'
import { getSale, listSales } from '../sales/api'

const paymentLabels: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  qris: 'QRIS',
}

export function ReceiptPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const saleId = searchParams.get('sale')

  const saleQuery = useQuery({
    queryKey: ['sales', 'detail', saleId],
    queryFn: () => getSale(Number(saleId)),
    enabled: Boolean(saleId),
  })

  const recentQuery = useQuery({
    queryKey: ['sales', 'recent'],
    queryFn: () => listSales({ per_page: 10 }),
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mencetak Struk Pembayaran</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tampilkan detail transaksi dan cetak struk pembayaran setelah transaksi berhasil.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!saleId ? (
            <EmptyState
              icon={<ReceiptText className="h-9 w-9" />}
              title="Pilih transaksi"
              description="Pilih salah satu transaksi terbaru di samping untuk menampilkan dan mencetak struk."
            />
          ) : saleQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              <Spinner /> Memuat struk…
            </div>
          ) : saleQuery.isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {apiErrorMessage(saleQuery.error)}
            </div>
          ) : saleQuery.data ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSearchParams({})}
                  >
                    <ArrowLeft className="h-4 w-4" /> Daftar transaksi
                  </Button>
                  <Badge tone="success">Transaksi berhasil</Badge>
                </div>
                <Button onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Cetak Struk
                </Button>
              </div>

              <Receipt sale={saleQuery.data} />
            </>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">Transaksi Terbaru</p>
            <p className="text-xs text-slate-500">Pilih untuk mencetak ulang struk</p>
          </div>

          {recentQuery.isLoading ? (
            <div className="flex items-center gap-2 px-4 py-6 text-sm text-slate-500">
              <Spinner /> Memuat…
            </div>
          ) : recentQuery.isError ? (
            <div className="px-4 py-6 text-sm text-red-600">
              {apiErrorMessage(recentQuery.error)}
            </div>
          ) : recentQuery.data && recentQuery.data.data.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-8 w-8" />}
              title="Belum ada transaksi"
              description="Struk akan tersedia setelah kasir melakukan penjualan."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentQuery.data?.data.map((sale) => (
                <li key={sale.id}>
                  <button
                    type="button"
                    onClick={() => setSearchParams({ sale: String(sale.id) })}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {sale.invoice_number}
                      </p>
                      <p className="text-xs text-slate-500">{formatDateTime(sale.created_at)}</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-slate-700">
                      {formatCurrency(sale.total)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function Receipt({ sale }: { sale: Sale }) {
  return (
    <div className="receipt-print mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="border-b border-dashed border-slate-300 pb-3 text-center">
        <h2 className="text-lg font-bold text-slate-900">DamaStore</h2>
        <p className="text-xs text-slate-500">Smart Store Management System</p>
      </div>

      <div className="mt-3 space-y-1 text-xs text-slate-600">
        <div className="flex justify-between">
          <span>No. Invoice</span>
          <span className="font-medium text-slate-800">{sale.invoice_number}</span>
        </div>
        <div className="flex justify-between">
          <span>Waktu</span>
          <span>{formatDateTime(sale.created_at)}</span>
        </div>
        <div className="flex justify-between">
          <span>Kasir</span>
          <span>{sale.user_name}</span>
        </div>
        {sale.customer_name && (
          <div className="flex justify-between">
            <span>Pelanggan</span>
            <span>{sale.customer_name}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Pembayaran</span>
          <span>{paymentLabels[sale.payment_method] ?? sale.payment_method}</span>
        </div>
      </div>

      <div className="mt-4 border-t border-dashed border-slate-300 pt-3">
        <table className="w-full text-xs">
          <tbody>
            {(sale.items ?? []).map((item) => (
              <tr key={item.id} className="align-top">
                <td className="py-1 pr-2 text-slate-700">
                  {item.product_name}
                  <p className="text-[11px] text-slate-500">
                    {formatNumber(item.quantity)} × {formatCurrency(item.unit_price)}
                  </p>
                </td>
                <td className="py-1 text-right font-medium text-slate-800">
                  {formatCurrency(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 space-y-1 border-t border-dashed border-slate-300 pt-3 text-xs">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span>{formatCurrency(sale.subtotal)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Diskon</span>
          <span>-{formatCurrency(sale.discount)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold text-slate-900">
          <span>Total</span>
          <span>{formatCurrency(sale.total)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Dibayar</span>
          <span>{formatCurrency(sale.paid_amount)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Kembalian</span>
          <span>{formatCurrency(sale.change_amount)}</span>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-slate-500">
        Terima kasih telah berbelanja di DamaStore.
      </p>
    </div>
  )
}
