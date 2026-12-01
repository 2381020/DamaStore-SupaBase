import { api } from '../../lib/api'
import type { Paginated, Product, ResourceResponse, StockMovement } from '../../types'

export interface ProductFilters {
  search?: string
  category_id?: number | ''
  low_stock?: boolean
  is_active?: boolean | ''
  page?: number
  per_page?: number
}

export interface ProductInput {
  name: string
  category_id: number
  sku?: string
  barcode?: string
  brand?: string
  description?: string
  purchase_price: number
  selling_price: number
  unit: string
  stock_quantity: number
  minimum_stock: number
  is_active: boolean
  image?: File | null
}

function buildParams(filters: ProductFilters) {
  const params: Record<string, string | number | boolean> = {}

  if (filters.search) {
    params.search = filters.search
  }
  if (filters.category_id !== undefined && filters.category_id !== '') {
    params.category_id = filters.category_id
  }
  if (filters.low_stock) {
    params.low_stock = true
  }
  if (filters.is_active !== undefined && filters.is_active !== '') {
    params.is_active = filters.is_active
  }
  if (filters.page) {
    params.page = filters.page
  }
  if (filters.per_page) {
    params.per_page = filters.per_page
  }

  return params
}

function toPayload(input: ProductInput) {
  return {
    category_id: input.category_id,
    sku: input.sku || null,
    barcode: input.barcode || null,
    name: input.name,
    description: input.description || null,
    brand: input.brand || null,
    purchase_price: input.purchase_price,
    selling_price: input.selling_price,
    unit: input.unit,
    stock_quantity: input.stock_quantity,
    minimum_stock: input.minimum_stock,
    is_active: input.is_active,
  }
}

function toFormData(input: ProductInput, spoofPut: boolean): FormData {
  const form = new FormData()
  form.append('category_id', String(input.category_id))
  form.append('name', input.name)
  form.append('purchase_price', String(input.purchase_price))
  form.append('selling_price', String(input.selling_price))
  form.append('unit', input.unit)
  form.append('stock_quantity', String(input.stock_quantity))
  form.append('minimum_stock', String(input.minimum_stock))
  form.append('is_active', input.is_active ? '1' : '0')

  if (input.sku) form.append('sku', input.sku)
  if (input.barcode) form.append('barcode', input.barcode)
  if (input.brand) form.append('brand', input.brand)
  if (input.description) form.append('description', input.description)
  if (input.image) form.append('image', input.image)
  if (spoofPut) form.append('_method', 'PUT')

  return form
}

export async function listProducts(filters: ProductFilters): Promise<Paginated<Product>> {
  const { data } = await api.get<Paginated<Product>>('/products', {
    params: buildParams(filters),
  })
  return data
}

export async function listLowStockProducts(filters: {
  search?: string
  page?: number
  per_page?: number
}): Promise<Paginated<Product>> {
  const { data } = await api.get<Paginated<Product>>('/products/low-stock', {
    params: {
      search: filters.search,
      page: filters.page,
      per_page: filters.per_page,
    },
  })
  return data
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const body = input.image ? toFormData(input, false) : toPayload(input)
  const { data } = await api.post<ResourceResponse<Product>>('/products', body)
  return data.data
}

export async function updateProduct(id: number, input: ProductInput): Promise<Product> {
  if (input.image) {
    const { data } = await api.post<ResourceResponse<Product>>(
      `/products/${id}`,
      toFormData(input, true),
    )
    return data.data
  }

  const { data } = await api.put<ResourceResponse<Product>>(`/products/${id}`, toPayload(input))
  return data.data
}

export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/products/${id}`)
}

export interface StockMovementFilters {
  product_id?: number
  movement_type?: 'masuk' | 'keluar' | 'penyesuaian'
  page?: number
  per_page?: number
}

export async function listStockMovements(filters: StockMovementFilters): Promise<Paginated<StockMovement>> {
  const { data } = await api.get<Paginated<StockMovement>>('/stock', {
    params: buildStockParams(filters),
  })
  return data
}

export async function createStockMovement(input: { product_id: number; movement_type: 'masuk' | 'keluar' | 'penyesuaian'; quantity: number; reason: string }): Promise<StockMovement> {
  const { data } = await api.post<ResourceResponse<StockMovement>>('/stock', input)
  return data.data
}

function buildStockParams(filters: StockMovementFilters) {
  const params: Record<string, string | number | boolean> = {}

  if (filters.product_id) {
    params.product_id = filters.product_id
  }
  if (filters.movement_type) {
    params.movement_type = filters.movement_type
  }
  if (filters.page) {
    params.page = filters.page
  }
  if (filters.per_page) {
    params.per_page = filters.per_page
  }

  return params
}
