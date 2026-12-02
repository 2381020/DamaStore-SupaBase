import { useDeferredValue, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Package, Plus, ScanLine, ShoppingCart, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency, formatNumber } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { PaymentMethod, Product } from '../../types'
import { listProducts } from '../products/api'
import { createSale } from './api'

interface CartItem {
  product: Product
  quantity: number
}

const paymentLabels: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  qris: 'QRIS',
}

export function SalesPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [discount, setDiscount] = useState('0')
  const [customerName, setCustomerName] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [paidAmount, setPaidAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [paidError, setPaidError] = useState<string | null>(null)

  const deferredSearch = useDeferredValue(search)

  const productsQuery = useQuery({
    queryKey: ['products', 'pos', deferredSearch],
    queryFn: () => listProducts({ search: deferredSearch, is_active: true, per_page: 60 }),
  })

  const saleMutation = useMutation({
    mutationFn: createSale,
    onSuccess: (sale) => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['sales'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setCart([])
      setDiscount('0')
      setCustomerName('')
      setPaidAmount('')
      setPaymentMethod('cash')
      success('Transaksi penjualan berhasil diproses.')
      navigate(`/receipts?sale=${sale.id}`)
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setError(message)
      toastError(message)
    },
  })

  const products = productsQuery.data?.data ?? []

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.product.selling_price) * item.quantity, 0),
    [cart],
  )
  const discountValue = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  const total = Math.max(subtotal - discountValue, 0)
  const paidValue = Number(paidAmount) || 0
  const change = Math.max(paidValue - total, 0)

  function addToCart(product: Product) {
    if (product.stock_quantity <= 0) {
      return
    }

    setError(null)
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id)

      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          return prev
        }

        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }

      return [...prev, { product, quantity: 1 }]
    })
  }

  function changeQuantity(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) {
            return item
          }

          const next = item.quantity + delta
          const capped = Math.min(Math.max(next, 0), item.product.stock_quantity)
          return { ...item, quantity: capped }
        })
        .filter((item) => item.quantity > 0),
    )
  }

  function removeFromCart(productId: number) {
    setCart((prev) => prev.filter((item) => item.product.id !== productId))
  }

  function useExactAmount() {
    setPaidAmount(String(total))
    setPaidError(null)
    setError(null)
  }

  function handleSubmit() {
    setError(null)
    setPaidError(null)

    if (cart.length === 0) {
      setError('Tambahkan minimal satu barang ke keranjang.')
      return
    }

    if (paidValue < total) {
      const message = 'Jumlah pembayaran kurang dari total belanja.'
      setError(message)
      setPaidError(message)
      return
    }

    saleMutation.mutate({
      customer_name: customerName || undefined,
      discount: discountValue,
      paid_amount: paidValue,
      payment_method: paymentMethod,
      items: cart.map((item) => ({ product_id: item.product.id, quantity: item.quantity })),
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Melakukan Transaksi Penjualan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pilih barang, tentukan jumlah, lalu hitung total pembayaran pelanggan.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <Input
              label="Cari barang"
              name="search"
              placeholder="Nama, SKU, atau barcode…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {productsQuery.isLoading ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              <Spinner /> Memuat barang…
            </div>
          ) : productsQuery.isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {apiErrorMessage(productsQuery.error)}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<Package className="h-9 w-9" />}
              title="Barang tidak ditemukan"
              description="Coba kata kunci lain atau pastikan barang sudah terdaftar."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => {
                const inCart = cart.find((item) => item.product.id === product.id)
                const remaining = product.stock_quantity - (inCart?.quantity ?? 0)

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={remaining <= 0}
                    className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500">{product.sku}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        {formatCurrency(product.selling_price)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                      <span>Stok: {formatNumber(remaining)} {product.unit}</span>
                      {inCart && (
                        <span className="font-medium text-emerald-600">
                          {inCart.quantity} di keranjang
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="sticky top-24 space-y-4 rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <ShoppingCart className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-slate-800">Keranjang</p>
                <p className="text-xs text-slate-500">{cart.length} jenis barang</p>
              </div>
            </div>

            <div className="max-h-72 space-y-3 overflow-y-auto px-4">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center text-sm text-slate-400">
                  <ScanLine className="mb-2 h-8 w-8" />
                  Belum ada barang dipilih.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(item.product.selling_price)} / {item.product.unit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Hapus ${item.product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-slate-300">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.product.id, -1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-slate-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.product.id, 1)}
                          disabled={item.quantity >= item.product.stock_quantity}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        {formatCurrency(Number(item.product.selling_price) * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-slate-200 px-4 py-4">
              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-inset ring-red-200">
                  {error}
                </div>
              )}

              <Input
                label="Nama pelanggan (opsional)"
                name="customer_name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Diskon (Rp)"
                  name="discount"
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                />
                <Select
                  label="Metode pembayaran"
                  name="payment_method"
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                >
                  {(Object.keys(paymentLabels) as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>
                      {paymentLabels[method]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Diskon</span>
                  <span>-{formatCurrency(discountValue)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-1 text-base font-bold text-slate-900">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>

              <div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label="Uang dibayar (Rp)"
                      name="paid_amount"
                      type="number"
                      min={0}
                      value={paidAmount}
                      onChange={(event) => {
                        setPaidAmount(event.target.value)
                        setPaidError(null)
                        setError(null)
                      }}
                      error={paidError ?? undefined}
                      placeholder="0"
                    />
                  </div>
                  <Button variant="secondary" onClick={useExactAmount} className="mb-0.5">
                    Pas
                  </Button>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Kembalian</span>
                  <span className="font-semibold text-emerald-600">{formatCurrency(change)}</span>
                </div>
              </div>

              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={saleMutation.isPending || cart.length === 0}
              >
                {saleMutation.isPending ? 'Memproses…' : 'Proses Pembayaran'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
