import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Eye, History, Printer, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency, formatDateTime, formatNumber } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { getSale, listSales } from '../sales/api'

const paymentLabels: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  qris: 'QRIS',
}

export function SalesHistoryPage() {
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<number | null>(null)

  const salesQuery = useQuery({
    queryKey: ['sales', { search, page }],
    queryFn: () => listSales({ search, page }),
  })

  const detailQuery = useQuery({
    queryKey: ['sales', 'detail', detailId],
    queryFn: () => getSale(detailId as number),
    enabled: detailId !== null,
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Melihat Riwayat Transaksi</h1>
        <p className="mt-1 text-sm text-slate-500">
          Lihat daftar transaksi yang pernah dilakukan beserta detailnya.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-xs">
            <Input
              label="Cari transaksi"
              name="search"
              placeholder="Nomor invoice atau pelanggan…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="flex items-center gap-2 pb-2 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            {salesQuery.isFetching ? 'Memuat…' : `${salesQuery.data?.meta.total ?? 0} transaksi`}
          </div>
        </div>

        {salesQuery.isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat transaksi…
          </div>
        ) : salesQuery.isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(salesQuery.error)}</div>
        ) : salesQuery.data && salesQuery.data.data.length === 0 ? (
          <EmptyState
            icon={<History className="h-9 w-9" />}
            title="Belum ada transaksi"
            description="Riwayat transaksi akan muncul setelah kasir melakukan penjualan."
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice</th>
                  <th className="px-4 py-3 font-semibold">Waktu</th>
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Kasir</th>
                  <th className="px-4 py-3 text-right font-semibold">Item</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Pembayaran</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesQuery.data?.data.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/60">
                    <td data-label="Invoice" className="px-4 py-3 font-medium text-slate-800">
                      {sale.invoice_number}
                    </td>
                    <td data-label="Waktu" className="px-4 py-3 text-slate-600">
                      {formatDateTime(sale.created_at)}
                    </td>
                    <td data-label="Pelanggan" className="px-4 py-3 text-slate-600">
                      {sale.customer_name || '-'}
                    </td>
                    <td data-label="Kasir" className="px-4 py-3 text-slate-600">
                      {sale.user_name}
                    </td>
                    <td data-label="Item" className="px-4 py-3 text-right text-slate-600">
                      {formatNumber(sale.items_count ?? 0)}
                    </td>
                    <td data-label="Total" className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatCurrency(sale.total)}
                    </td>
                    <td data-label="Pembayaran" className="px-4 py-3">
                      <Badge tone="info">
                        {paymentLabels[sale.payment_method] ?? sale.payment_method}
                      </Badge>
                    </td>
                    <td data-label="" className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailId(sale.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/receipts?sale=${sale.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                        >
                          <Printer className="h-3.5 w-3.5" /> Struk
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {salesQuery.data && <Pagination meta={salesQuery.data.meta} onPageChange={setPage} />}
      </div>

      <Modal
        open={detailId !== null}
        title="Detail Transaksi"
        description={detailQuery.data?.invoice_number}
        onClose={() => setDetailId(null)}
        className="max-w-2xl"
      >
        {detailQuery.isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Spinner /> Memuat detail…
          </div>
        ) : detailQuery.isError ? (
          <div className="py-6 text-sm text-red-600">{apiErrorMessage(detailQuery.error)}</div>
        ) : detailQuery.data ? (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Waktu transaksi</p>
                <p className="font-medium text-slate-800">
                  {formatDateTime(detailQuery.data.created_at)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Kasir</p>
                <p className="font-medium text-slate-800">{detailQuery.data.user_name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pelanggan</p>
                <p className="font-medium text-slate-800">
                  {detailQuery.data.customer_name || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Metode pembayaran</p>
                <p className="font-medium text-slate-800">
                  {paymentLabels[detailQuery.data.payment_method] ??
                    detailQuery.data.payment_method}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 p-3 sm:p-0">
              <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Barang</th>
                    <th className="px-3 py-2 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Harga</th>
                    <th className="px-3 py-2 text-right font-semibold">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(detailQuery.data.items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td data-label="Barang" className="px-3 py-2 text-slate-700">
                        {item.product_name}
                      </td>
                      <td data-label="Qty" className="px-3 py-2 text-right text-slate-600">
                        {formatNumber(item.quantity)} {item.unit}
                      </td>
                      <td data-label="Harga" className="px-3 py-2 text-right text-slate-600">
                        {formatCurrency(item.unit_price)}
                      </td>
                      <td data-label="Subtotal" className="px-3 py-2 text-right font-medium text-slate-800">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(detailQuery.data.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Diskon</span>
                <span>-{formatCurrency(detailQuery.data.discount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(detailQuery.data.total)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Dibayar</span>
                <span>{formatCurrency(detailQuery.data.paid_amount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Kembalian</span>
                <span>{formatCurrency(detailQuery.data.change_amount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setDetailId(null)
                  navigate(`/receipts?sale=${detailQuery.data?.id}`)
                }}
              >
                <Printer className="h-4 w-4" /> Cetak Struk
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
