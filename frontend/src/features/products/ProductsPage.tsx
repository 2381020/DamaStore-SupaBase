import { useDeferredValue, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageOff, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { apiErrorMessage } from '../../lib/api'
import { cn, formatCurrency, formatNumber } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { Product } from '../../types'
import { useAuth } from '../auth/AuthContext'
import { listCategories } from '../categories/api'
import { createProduct, deleteProduct, listProducts, updateProduct } from './api'
import type { ProductInput } from './api'
import { ProductFormModal } from './ProductFormModal'

type StatusFilter = 'all' | 'active' | 'inactive'

export function ProductsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()
  const [searchParams] = useSearchParams()
  const initialLowStock = searchParams.get('low_stock') === '1'

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [status, setStatus] = useState<StatusFilter>(initialLowStock ? 'active' : 'all')
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStock)
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const deferredSearch = useDeferredValue(search)
  const canManage = Boolean(user?.role && ['owner', 'admin'].includes(user.role.slug))

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'options'],
    queryFn: () => listCategories({ per_page: 100 }),
  })

  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: ['products', { search: deferredSearch, categoryFilter, status, lowStockOnly, page }],
    queryFn: () =>
      listProducts({
        search: deferredSearch,
        category_id: categoryFilter === '' ? '' : Number(categoryFilter),
        is_active: status === 'all' ? '' : status === 'active',
        low_stock: lowStockOnly,
        page,
      }),
  })

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['products'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['categories'] })
  }

  const saveMutation = useMutation({
    mutationFn: (input: ProductInput) =>
      editing ? updateProduct(editing.id, input) : createProduct(input),
    onSuccess: () => {
      invalidate()
      success(editing ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.')
      closeModal()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteProduct(id),
    onSuccess: () => {
      setActionError(null)
      invalidate()
      success('Produk berhasil dihapus.')
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setActionError(message)
      toastError(message)
    },
  })

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setFormError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
    setFormError(null)
  }

  function handleDelete(product: Product) {
    if (window.confirm(`Hapus produk "${product.name}"? Produk yang sudah dipakai transaksi tidak akan hilang permanen.`)) {
      deleteMutation.mutate(product.id)
    }
  }

  const categories = categoriesQuery.data?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Produk</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola katalog produk, harga, dan batas minimum stok.
          </p>
        </div>
        {canManage && (
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah Produk
          </Button>
        )}
      </div>

      {actionError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Cari produk"
            name="search"
            placeholder="Nama, SKU, barcode…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
          <Select
            label="Kategori"
            name="category"
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            name="status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as StatusFilter)
              setPage(1)
            }}
          >
            <option value="all">Semua status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </Select>
          <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mb-2 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              checked={lowStockOnly}
              onChange={(event) => {
                setLowStockOnly(event.target.checked)
                setPage(1)
              }}
            />
            <span className="mb-1.5">Hanya stok menipis</span>
          </label>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2 text-xs text-slate-500">
          <Search className="h-3.5 w-3.5" />
          {isFetching ? 'Memuat…' : `${data?.meta.total ?? 0} produk ditemukan`}
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat produk…
          </div>
        ) : isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(error)}</div>
        ) : data && data.data.length === 0 ? (
          <EmptyState
            icon={<Package className="h-9 w-9" />}
            title="Belum ada produk"
            description="Tambahkan produk pertama Anda untuk mulai berjualan."
            action={
              canManage ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Produk
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Produk</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-right font-semibold">Harga Beli</th>
                  <th className="px-4 py-3 text-right font-semibold">Harga Jual</th>
                  <th className="px-4 py-3 font-semibold">Stok</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {canManage && <th className="px-4 py-3 text-right font-semibold">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/60">
                    <td data-label="Produk" className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageOff className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">{product.name}</p>
                          <p className="text-xs text-slate-500">
                            {product.sku}
                            {product.brand ? ` · ${product.brand}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Kategori" className="px-4 py-3 text-slate-600">
                      {product.category?.name ?? '-'}
                    </td>
                    <td data-label="Harga Beli" className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(product.purchase_price)}
                    </td>
                    <td data-label="Harga Jual" className="px-4 py-3 text-right font-medium text-slate-800">
                      {formatCurrency(product.selling_price)}
                    </td>
                    <td data-label="Stok" className="px-4 py-3">
                      <div className="flex flex-col items-end gap-1 sm:items-start">
                        <p className="font-semibold text-slate-800">
                          {formatNumber(product.stock_quantity)} {product.unit}
                        </p>
                        {product.stock_quantity <= 0 ? (
                          <Badge tone="danger">Habis</Badge>
                        ) : product.is_low_stock ? (
                          <Badge tone="warning">Menipis</Badge>
                        ) : (
                          <Badge tone="success">Aman</Badge>
                        )}
                      </div>
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge tone={product.is_active ? 'success' : 'neutral'}>
                        {product.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    {canManage && (
                      <td data-label="" className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(product)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deleteMutation.isPending}
                            className={cn(
                              'rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600',
                              deleteMutation.isPending && 'opacity-50',
                            )}
                            aria-label={`Hapus ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && <Pagination meta={data.meta} onPageChange={setPage} />}
      </div>

      <ProductFormModal
        open={modalOpen}
        product={editing}
        categories={categories}
        submitting={saveMutation.isPending}
        error={formError}
        onClose={closeModal}
        onSubmit={(input) => saveMutation.mutate(input)}
      />
    </div>
  )
}
