import { useDeferredValue, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Boxes, Package, PackageX, Search, SlidersHorizontal } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { formatNumber } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import type { Product } from '../../types'
import { listProducts } from '../products/api'
import { StockMovementModal } from './StockMovementModal'

type StockFilter = 'all' | 'low'

export function StockAvailabilityPage() {
  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')
  const [page, setPage] = useState(1)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const deferredSearch = useDeferredValue(search)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['products', 'availability', { search: deferredSearch, stockFilter, page }],
    queryFn: () =>
      listProducts({
        search: deferredSearch,
        low_stock: stockFilter === 'low',
        is_active: true,
        page,
      }),
  })

  const products = data?.data ?? []
  const lowStockCount = products.filter(
    (product) => product.stock_quantity > 0 && product.stock_quantity <= product.minimum_stock,
  ).length
  const outOfStockCount = products.filter((product) => product.stock_quantity <= 0).length

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mengelola Ketersediaan Stok</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pantau jumlah stok, identifikasi stok menipis atau habis, dan perbarui ketersediaan barang.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Barang Ditampilkan</p>
            <p className="text-lg font-bold text-slate-900">{formatNumber(data?.meta.total ?? 0)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Stok Menipis (halaman ini)</p>
            <p className="text-lg font-bold text-slate-900">{formatNumber(lowStockCount)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <PackageX className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Stok Habis (halaman ini)</p>
            <p className="text-lg font-bold text-slate-900">{formatNumber(outOfStockCount)}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            label="Cari barang"
            name="search"
            placeholder="Nama, SKU, barcode…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
          <Select
            label="Kondisi stok"
            name="stock_filter"
            value={stockFilter}
            onChange={(event) => {
              setStockFilter(event.target.value as StockFilter)
              setPage(1)
            }}
          >
            <option value="all">Semua barang</option>
            <option value="low">Stok menipis atau habis</option>
          </Select>
          <div className="flex items-end gap-2 pb-2 text-sm text-slate-500">
            <Search className="mb-1 h-4 w-4" />
            <span className="mb-0.5">Menampilkan data ketersediaan barang</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat data stok…
          </div>
        ) : isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(error)}</div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-9 w-9" />}
            title="Tidak ada barang"
            description="Belum ada barang yang cocok dengan filter ketersediaan stok."
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Barang</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-right font-semibold">Stok Saat Ini</th>
                  <th className="px-4 py-3 text-right font-semibold">Batas Minimum</th>
                  <th className="px-4 py-3 font-semibold">Kondisi</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/60">
                    <td data-label="Barang" className="px-4 py-3">
                      <p className="font-medium text-slate-800">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.sku}</p>
                    </td>
                    <td data-label="Kategori" className="px-4 py-3 text-slate-600">
                      {product.category?.name ?? '-'}
                    </td>
                    <td data-label="Stok Saat Ini" className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatNumber(product.stock_quantity)} {product.unit}
                    </td>
                    <td data-label="Batas Minimum" className="px-4 py-3 text-right text-slate-600">
                      {formatNumber(product.minimum_stock)}
                    </td>
                    <td data-label="Kondisi" className="px-4 py-3">
                      {product.stock_quantity <= 0 ? (
                        <Badge tone="danger">Habis</Badge>
                      ) : product.is_low_stock ? (
                        <Badge tone="warning">Menipis</Badge>
                      ) : (
                        <Badge tone="success">Aman</Badge>
                      )}
                    </td>
                    <td data-label="" className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" /> Kelola stok
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && <Pagination meta={data.meta} onPageChange={setPage} />}
      </div>

      <StockMovementModal
        open={selectedProduct !== null}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}
