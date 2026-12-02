import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import type { Category, Product } from '../../types'
import type { ProductInput } from './api'

interface ProductFormModalProps {
  open: boolean
  product: Product | null
  categories: Category[]
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: ProductInput) => void
}

export function ProductFormModal({
  open,
  product,
  categories,
  submitting,
  error,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sku, setSku] = useState('')
  const [barcode, setBarcode] = useState('')
  const [brand, setBrand] = useState('')
  const [unit, setUnit] = useState('pcs')
  const [purchasePrice, setPurchasePrice] = useState('0')
  const [sellingPrice, setSellingPrice] = useState('0')
  const [stockQuantity, setStockQuantity] = useState('0')
  const [minimumStock, setMinimumStock] = useState('0')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [image, setImage] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) {
      return
    }

    setName(product?.name ?? '')
    setCategoryId(product ? String(product.category_id) : '')
    setSku(product?.sku ?? '')
    setBarcode(product?.barcode ?? '')
    setBrand(product?.brand ?? '')
    setUnit(product?.unit ?? 'pcs')
    setPurchasePrice(product?.purchase_price ?? '0')
    setSellingPrice(product?.selling_price ?? '0')
    setStockQuantity(String(product?.stock_quantity ?? 0))
    setMinimumStock(String(product?.minimum_stock ?? 0))
    setDescription(product?.description ?? '')
    setIsActive(product?.is_active ?? true)
    setImage(null)
    setErrors({})
  }, [open, product])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}

    if (name.trim().length < 2) {
      nextErrors.name = 'Nama produk minimal 2 karakter.'
    }

    if (!categoryId) {
      nextErrors.category_id = 'Pilih kategori produk.'
    }

    if (!unit.trim()) {
      nextErrors.unit = 'Satuan wajib diisi.'
    }

    if (Number(purchasePrice) < 0) {
      nextErrors.purchase_price = 'Harga beli tidak boleh negatif.'
    }

    if (Number(sellingPrice) < 0) {
      nextErrors.selling_price = 'Harga jual tidak boleh negatif.'
    }

    if (Number(stockQuantity) < 0) {
      nextErrors.stock_quantity = 'Stok awal tidak boleh negatif.'
    }

    if (Number(minimumStock) < 0) {
      nextErrors.minimum_stock = 'Batas minimum tidak boleh negatif.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSubmit({
      name: name.trim(),
      category_id: Number(categoryId),
      sku: sku.trim(),
      barcode: barcode.trim(),
      brand: brand.trim(),
      description: description.trim(),
      purchase_price: Number(purchasePrice || 0),
      selling_price: Number(sellingPrice || 0),
      unit: unit.trim() || 'pcs',
      stock_quantity: Number(stockQuantity || 0),
      minimum_stock: Number(minimumStock || 0),
      is_active: isActive,
      image,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Edit Produk' : 'Tambah Produk'}
      description="Lengkapi informasi produk. SKU kosong akan dibuat otomatis."
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nama Produk"
            name="name"
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((prev) => ({ ...prev, name: '' }))
            }}
            error={errors.name}
            placeholder="Indomie Goreng"
            className="sm:col-span-2"
          />
          <Select
            label="Kategori"
            name="category_id"
            required
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value)
              setErrors((prev) => ({ ...prev, category_id: '' }))
            }}
            error={errors.category_id}
          >
            <option value="" disabled>
              Pilih kategori
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Input
            label="SKU"
            name="sku"
            value={sku}
            onChange={(event) => setSku(event.target.value)}
            placeholder="Otomatis jika kosong"
            hint="Kosongkan untuk dibuat otomatis"
          />
          <Input
            label="Barcode"
            name="barcode"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            placeholder="899xxxxxxxxx"
          />
          <Input
            label="Brand"
            name="brand"
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            placeholder="Indofood"
          />
          <Input
            label="Satuan"
            name="unit"
            value={unit}
            onChange={(event) => {
              setUnit(event.target.value)
              setErrors((prev) => ({ ...prev, unit: '' }))
            }}
            error={errors.unit}
            placeholder="pcs"
          />
          <Input
            label="Harga Beli"
            name="purchase_price"
            type="number"
            min={0}
            step="0.01"
            required
            value={purchasePrice}
            onChange={(event) => {
              setPurchasePrice(event.target.value)
              setErrors((prev) => ({ ...prev, purchase_price: '' }))
            }}
            error={errors.purchase_price}
          />
          <Input
            label="Harga Jual"
            name="selling_price"
            type="number"
            min={0}
            step="0.01"
            required
            value={sellingPrice}
            onChange={(event) => {
              setSellingPrice(event.target.value)
              setErrors((prev) => ({ ...prev, selling_price: '' }))
            }}
            error={errors.selling_price}
          />
          {product ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Stok Saat Ini</span>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {product.stock_quantity} {product.unit}
              </div>
              <p className="text-xs text-slate-500">
                Perubahan stok dilakukan melalui modul inventaris (fase 2).
              </p>
            </div>
          ) : (
            <Input
              label="Stok Awal"
              name="stock_quantity"
              type="number"
              min={0}
              value={stockQuantity}
              onChange={(event) => {
                setStockQuantity(event.target.value)
                setErrors((prev) => ({ ...prev, stock_quantity: '' }))
              }}
              error={errors.stock_quantity}
            />
          )}
          <Input
            label="Batas Minimum Stok"
            name="minimum_stock"
            type="number"
            min={0}
            value={minimumStock}
            onChange={(event) => {
              setMinimumStock(event.target.value)
              setErrors((prev) => ({ ...prev, minimum_stock: '' }))
            }}
            error={errors.minimum_stock}
          />
        </div>

        <Textarea
          label="Deskripsi"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Deskripsi produk (opsional)"
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">Foto Produk</span>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 transition hover:border-emerald-400 hover:bg-emerald-50/40">
            <ImagePlus className="h-4 w-4 text-slate-400" />
            <span>{image ? image.name : 'Pilih gambar (opsional)'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => setImage(event.target.files?.[0] ?? null)}
            />
          </label>
          {product?.image_url && !image && (
            <p className="text-xs text-slate-500">Foto saat ini akan dipertahankan jika tidak diganti.</p>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Produk aktif
        </label>

        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
