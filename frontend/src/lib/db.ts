import type {
  Category,
  CustomerDebt,
  Paginated,
  Product,
  Purchase,
  PurchaseItem,
  Role,
  Sale,
  SaleItem,
  StockMovement,
  Supplier,
  User,
} from '../types'
import { PRODUCT_IMAGE_BUCKET, supabase } from './supabase'

export type DbRow = Record<string, any>

export const DEFAULT_PER_PAGE = 15

export function toNumber(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

export function toMoney(value: unknown): string {
  return toNumber(value).toFixed(2)
}

export function pageRange(page = 1, perPage = DEFAULT_PER_PAGE) {
  const current = Math.max(1, Math.trunc(page) || 1)
  const size = Math.min(Math.max(Math.trunc(perPage) || DEFAULT_PER_PAGE, 1), 100)
  const from = (current - 1) * size

  return { from, to: from + size - 1, page: current, perPage: size }
}

export function buildPaginated<T>(
  rows: T[],
  count: number | null,
  page: number,
  perPage: number,
): Paginated<T> {
  const total = count ?? rows.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const from = total === 0 ? null : (page - 1) * perPage + 1
  const to = total === 0 ? null : Math.min(page * perPage, total)

  return {
    data: rows,
    meta: {
      current_page: page,
      last_page: lastPage,
      per_page: perPage,
      total,
      from,
      to,
    },
    links: {
      first: null,
      last: null,
      prev: null,
      next: null,
    },
  }
}

export function productImageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null
  }

  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  return supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}

export function mapRole(row: DbRow): Role {
  return {
    id: toNumber(row.id),
    name: row.name ?? '',
    slug: row.slug ?? '',
    description: row.description ?? null,
  }
}

export function mapUser(row: DbRow): User {
  return {
    id: row.id,
    name: row.name ?? '',
    username: row.username ?? null,
    email: row.email ?? '',
    phone: row.phone ?? null,
    is_active: Boolean(row.is_active),
    role: row.role ? mapRole(row.role) : undefined,
    last_login_at: row.last_login_at ?? null,
    created_at: row.created_at,
  }
}

export function mapCategory(row: DbRow, productsCount?: number): Category {
  const relationCount = Array.isArray(row.products) ? row.products[0]?.count : undefined

  return {
    id: toNumber(row.id),
    name: row.name ?? '',
    slug: row.slug ?? '',
    description: row.description ?? null,
    is_active: Boolean(row.is_active),
    products_count:
      productsCount ?? row.products_count ?? (relationCount === undefined ? undefined : toNumber(relationCount)),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function mapSupplier(row: DbRow): Supplier {
  return {
    id: toNumber(row.id),
    name: row.name ?? '',
    contact_person: row.contact_person ?? null,
    phone: row.phone ?? null,
    email: row.email ?? null,
    address: row.address ?? null,
    notes: row.notes ?? null,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function mapProduct(row: DbRow): Product {
  return {
    id: toNumber(row.id),
    sku: row.sku ?? '',
    barcode: row.barcode ?? null,
    name: row.name ?? '',
    description: row.description ?? null,
    brand: row.brand ?? null,
    purchase_price: toMoney(row.purchase_price),
    selling_price: toMoney(row.selling_price),
    unit: row.unit ?? 'pcs',
    stock_quantity: toNumber(row.stock_quantity),
    minimum_stock: toNumber(row.minimum_stock),
    is_low_stock:
      row.is_low_stock === undefined
        ? toNumber(row.stock_quantity) <= toNumber(row.minimum_stock)
        : Boolean(row.is_low_stock),
    is_active: Boolean(row.is_active),
    image_url: productImageUrl(row.image_path),
    category_id: toNumber(row.category_id),
    category: row.category ? mapCategory(row.category) : undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function mapStockMovement(row: DbRow): StockMovement {
  return {
    id: toNumber(row.id),
    product_id: toNumber(row.product_id),
    movement_type: row.movement_type ?? 'masuk',
    quantity: toNumber(row.quantity),
    stock_before: toNumber(row.stock_before),
    stock_after: toNumber(row.stock_after),
    reason: row.reason ?? '',
    user_name: row.user?.name ?? row.user_name ?? '-',
    created_at: row.created_at,
  }
}

export function mapSaleItem(row: DbRow): SaleItem {
  return {
    id: toNumber(row.id),
    product_id: row.product_id === null || row.product_id === undefined ? null : toNumber(row.product_id),
    product_name: row.product_name ?? '',
    unit: row.unit ?? 'pcs',
    unit_price: toMoney(row.unit_price),
    quantity: toNumber(row.quantity),
    subtotal: toMoney(row.subtotal),
  }
}

export function mapSale(row: DbRow, items?: SaleItem[]): Sale {
  const countValue = Array.isArray(row.item_count) ? row.item_count[0]?.count : row.items_count

  return {
    id: toNumber(row.id),
    invoice_number: row.invoice_number ?? '',
    customer_name: row.customer_name ?? null,
    subtotal: toMoney(row.subtotal),
    discount: toMoney(row.discount),
    total: toMoney(row.total),
    paid_amount: toMoney(row.paid_amount),
    change_amount: toMoney(row.change_amount),
    payment_method: row.payment_method ?? 'cash',
    user_name: row.user?.name ?? row.user_name ?? '-',
    items_count:
      countValue === undefined || countValue === null ? undefined : toNumber(countValue),
    items,
    created_at: row.created_at,
  }
}

export function mapPurchaseItem(row: DbRow): PurchaseItem {
  return {
    id: toNumber(row.id),
    product_id: row.product_id === null || row.product_id === undefined ? null : toNumber(row.product_id),
    product_name: row.product_name ?? '',
    unit: row.unit ?? 'pcs',
    unit_cost: toMoney(row.unit_cost),
    quantity: toNumber(row.quantity),
    subtotal: toMoney(row.subtotal),
  }
}

export function mapPurchase(row: DbRow, items?: PurchaseItem[]): Purchase {
  const countValue = Array.isArray(row.item_count) ? row.item_count[0]?.count : row.items_count

  return {
    id: toNumber(row.id),
    invoice_number: row.invoice_number ?? '',
    supplier_id: row.supplier_id === null || row.supplier_id === undefined ? null : toNumber(row.supplier_id),
    supplier_name: row.supplier?.name ?? row.supplier_name ?? null,
    total: toMoney(row.total),
    notes: row.notes ?? null,
    purchased_at: row.purchased_at ?? '',
    user_name: row.user?.name ?? row.user_name ?? '-',
    items_count:
      countValue === undefined || countValue === null ? undefined : toNumber(countValue),
    items,
    created_at: row.created_at,
  }
}

export function mapDebt(row: DbRow): CustomerDebt {
  const amount = toNumber(row.amount)
  const paid = toNumber(row.paid_amount)
  const outstanding = amount - paid

  return {
    id: toNumber(row.id),
    customer_name: row.customer_name ?? '',
    phone: row.phone ?? null,
    type: row.type ?? 'piutang',
    amount: toMoney(amount),
    paid_amount: toMoney(paid),
    outstanding: Math.max(0, outstanding),
    status:
      row.status ??
      (outstanding <= 0 ? 'paid' : paid > 0 ? 'partial' : 'open'),
    due_date: row.due_date ?? null,
    notes: row.notes ?? null,
    created_at: row.created_at,
  }
}
