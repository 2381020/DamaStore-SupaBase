import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Plus, Search, ShoppingBasket, Trash2, Truck } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency, formatDateTime, formatNumber } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { Purchase } from '../../types'
import { listProducts } from '../products/api'
import { listSuppliers } from '../suppliers/api'
import { createPurchase, getPurchase, listPurchases } from './api'

interface PurchaseFormItem {
  product_id: string
  quantity: string
  unit_cost: string
}

const emptyItem: PurchaseFormItem = { product_id: '', quantity: '1', unit_cost: '' }

const INITIAL_DATE = new Date().toISOString().slice(0, 10)

export function PurchasesPage() {
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [purchasedAt, setPurchasedAt] = useState(INITIAL_DATE)
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<PurchaseFormItem[]>([{ ...emptyItem }])
  const [formError, setFormError] = useState<string | null>(null)

  const [detailId, setDetailId] = useState<number | null>(null)

  const purchasesQuery = useQuery({
    queryKey: ['purchases', { search, page }],
    queryFn: () => listPurchases({ search, page }),
  })

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', 'options'],
    queryFn: () => listSuppliers({ is_active: true, per_page: 100 }),
  })

  const productsQuery = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ is_active: true, per_page: 100 }),
  })

  const detailQuery = useQuery({
    queryKey: ['purchases', 'detail', detailId],
    queryFn: () => getPurchase(detailId as number),
    enabled: detailId !== null,
  })

  const createMutation = useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['purchases'] })
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      success('Pembelian berhasil dicatat dan stok telah diperbarui.')
      closeCreate()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const products = productsQuery.data?.data ?? []
  const suppliers = suppliersQuery.data?.data ?? []

  function openCreate() {
    setSupplierId('')
    setPurchasedAt(INITIAL_DATE)
    setNotes('')
    setItems([{ ...emptyItem }])
    setFormError(null)
    setCreateOpen(true)
  }

  function closeCreate() {
    setCreateOpen(false)
    setFormError(null)
  }

  function updateItem(index: number, patch: Partial<PurchaseFormItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  function onProductChange(index: number, productId: string) {
    const product = products.find((item) => item.id === Number(productId))
    updateItem(index, {
      product_id: productId,
      unit_cost: product ? String(product.purchase_price) : '',
    })
  }

  function removeItem(index: number) {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)))
  }

  const formTotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 0
    const cost = Number(item.unit_cost) || 0
    return sum + quantity * cost
  }, 0)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const payloadItems = items
      .filter((item) => item.product_id)
      .map((item) => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity) || 0,
        unit_cost: Number(item.unit_cost) || 0,
      }))

    function showError(message: string) {
      setFormError(message)
    }

    if (payloadItems.length === 0) {
      showError('Pilih minimal satu barang untuk dibeli.')
      return
    }

    if (payloadItems.some((item) => item.quantity < 1)) {
      showError('Jumlah setiap barang minimal 1.')
      return
    }

    if (payloadItems.some((item) => item.unit_cost < 0)) {
      showError('Harga beli tidak boleh negatif.')
      return
    }

    createMutation.mutate({
      supplier_id: supplierId ? Number(supplierId) : null,
      notes: notes || undefined,
      purchased_at: purchasedAt || undefined,
      items: payloadItems,
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mengelola Pembelian Barang</h1>
          <p className="mt-1 text-sm text-slate-500">
            Catat pembelian barang untuk menambah persediaan toko.
          </p>
        </div>
        <Button className="w-full sm:w-auto" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Tambah Pembelian
        </Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-xs">
            <Input
              label="Cari pembelian"
              name="search"
              placeholder="Nomor invoice atau catatan…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="flex items-center gap-2 pb-2 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            {purchasesQuery.isFetching
              ? 'Memuat…'
              : `${purchasesQuery.data?.meta.total ?? 0} pembelian`}
          </div>
        </div>

        {purchasesQuery.isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat pembelian…
          </div>
        ) : purchasesQuery.isError ? (
          <div className="px-4 py-10 text-sm text-red-600">
            {apiErrorMessage(purchasesQuery.error)}
          </div>
        ) : purchasesQuery.data && purchasesQuery.data.data.length === 0 ? (
          <EmptyState
            icon={<ShoppingBasket className="h-9 w-9" />}
            title="Belum ada pembelian"
            description="Catat pembelian pertama untuk menambah persediaan barang."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah Pembelian
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice</th>
                  <th className="px-4 py-3 font-semibold">Supplier</th>
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 text-right font-semibold">Jumlah Item</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Dicatat Oleh</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchasesQuery.data?.data.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50/60">
                    <td data-label="Invoice" className="px-4 py-3">
                      <p className="font-medium text-slate-800">{purchase.invoice_number}</p>
                      {purchase.notes && (
                        <p className="max-w-xs truncate text-xs text-slate-500">{purchase.notes}</p>
                      )}
                    </td>
                    <td data-label="Supplier" className="px-4 py-3 text-slate-600">
                      {purchase.supplier_name || '-'}
                    </td>
                    <td data-label="Tanggal" className="px-4 py-3 text-slate-600">
                      {purchase.purchased_at}
                    </td>
                    <td data-label="Jumlah Item" className="px-4 py-3 text-right text-slate-600">
                      {formatNumber(purchase.items_count ?? 0)}
                    </td>
                    <td data-label="Total" className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatCurrency(purchase.total)}
                    </td>
                    <td data-label="Dicatat Oleh" className="px-4 py-3 text-slate-600">
                      {purchase.user_name}
                    </td>
                    <td data-label="" className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setDetailId(purchase.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {purchasesQuery.data && (
          <Pagination meta={purchasesQuery.data.meta} onPageChange={setPage} />
        )}
      </div>

      <Modal
        open={createOpen}
        title="Tambah Pembelian Barang"
        description="Catat pembelian untuk menambah stok persediaan toko."
        onClose={closeCreate}
        className="max-w-3xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Supplier"
              name="supplier_id"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
            >
              <option value="">Tanpa supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </Select>
            <Input
              label="Tanggal pembelian"
              name="purchased_at"
              type="date"
              value={purchasedAt}
              onChange={(event) => setPurchasedAt(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700">Barang yang dibeli</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setItems((prev) => [...prev, { ...emptyItem }])}
              >
                <Plus className="h-3.5 w-3.5" /> Baris
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_90px_130px_auto]"
                >
                  <Select
                    label="Barang"
                    name={`product-${index}`}
                    value={item.product_id}
                    onChange={(event) => onProductChange(index, event.target.value)}
                  >
                    <option value="">Pilih barang</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} (stok {product.stock_quantity})
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Jumlah"
                    name={`quantity-${index}`}
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(event) => updateItem(index, { quantity: event.target.value })}
                  />
                  <Input
                    label="Harga beli"
                    name={`unit_cost-${index}`}
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.unit_cost}
                    onChange={(event) => updateItem(index, { unit_cost: event.target.value })}
                  />
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      disabled={items.length === 1}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                      aria-label="Hapus baris"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Textarea
            label="Catatan"
            name="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Nomor nota supplier, keterangan tambahan…"
          />

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div>
              <p className="text-xs text-slate-500">Total pembelian</p>
              <p className="text-lg font-bold text-slate-900">{formatCurrency(formTotal)}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={closeCreate}>
                Batal
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Menyimpan…' : 'Simpan Pembelian'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailId !== null}
        title="Detail Pembelian"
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
          <PurchaseDetail purchase={detailQuery.data} />
        ) : null}
      </Modal>
    </div>
  )
}

function PurchaseDetail({ purchase }: { purchase: Purchase }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-slate-500">Supplier</p>
          <p className="font-medium text-slate-800">{purchase.supplier_name || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Tanggal pembelian</p>
          <p className="font-medium text-slate-800">{purchase.purchased_at}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Dicatat oleh</p>
          <p className="font-medium text-slate-800">{purchase.user_name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Dibuat pada</p>
          <p className="font-medium text-slate-800">{formatDateTime(purchase.created_at)}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 p-3 sm:p-0">
        <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2 font-semibold">Barang</th>
              <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
              <th className="px-3 py-2 text-right font-semibold">Harga</th>
              <th className="px-3 py-2 text-right font-semibold">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(purchase.items ?? []).map((item) => (
              <tr key={item.id}>
                <td data-label="Barang" className="px-3 py-2 text-slate-700">
                  {item.product_name}
                </td>
                <td data-label="Jumlah" className="px-3 py-2 text-right text-slate-600">
                  {formatNumber(item.quantity)} {item.unit}
                </td>
                <td data-label="Harga" className="px-3 py-2 text-right text-slate-600">
                  {formatCurrency(item.unit_cost)}
                </td>
                <td data-label="Subtotal" className="px-3 py-2 text-right font-medium text-slate-800">
                  {formatCurrency(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {purchase.notes && (
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <Truck className="mr-1 inline h-4 w-4" /> {purchase.notes}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-200 pt-3">
        <p className="text-sm text-slate-500">Total pembelian</p>
        <p className="text-lg font-bold text-slate-900">{formatCurrency(purchase.total)}</p>
      </div>
    </div>
  )
}
