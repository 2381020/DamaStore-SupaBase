import { buildPaginated, mapProduct, mapStockMovement, pageRange } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { PRODUCT_IMAGE_BUCKET, supabase } from '../../lib/supabase'
import type { Paginated, Product, StockMovement } from '../../types'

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

export interface StockMovementFilters {
  product_id?: number
  movement_type?: 'masuk' | 'keluar' | 'penyesuaian'
  page?: number
  per_page?: number
}

function sanitizeSearch(value: string): string {
  return value.replace(/[%,()*]/g, ' ').trim()
}

function generateSku(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let suffix = ''

  for (let index = 0; index < 8; index += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)]
  }

  return `SKU-${suffix}`
}

async function uploadImage(file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    })

  if (error) {
    throw error
  }

  return path
}

async function removeImage(path: string | null | undefined): Promise<void> {
  if (!path || path.startsWith('http://') || path.startsWith('https://')) {
    return
  }

  await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([path])
}

export async function listProducts(filters: ProductFilters): Promise<Paginated<Product>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase.from('products').select('*, category:categories(*)', { count: 'exact' })

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(
      `name.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%`,
    )
  }

  if (filters.category_id !== undefined && filters.category_id !== '') {
    query = query.eq('category_id', filters.category_id)
  }

  if (filters.is_active !== undefined && filters.is_active !== '') {
    query = query.eq('is_active', filters.is_active)
  }

  if (filters.low_stock) {
    query = query.eq('is_low_stock', true)
  }

  const { data, count, error } = await query.order('name', { ascending: true }).range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapProduct(row)),
    count,
    page,
    perPage,
  )
}

export async function listLowStockProducts(filters: {
  search?: string
  page?: number
  per_page?: number
}): Promise<Paginated<Product>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase
    .from('products')
    .select('*, category:categories(*)', { count: 'exact' })
    .eq('is_low_stock', true)

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(
      `name.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%`,
    )
  }

  const { data, count, error } = await query.order('name', { ascending: true }).range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapProduct(row)),
    count,
    page,
    perPage,
  )
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const imagePath = input.image ? await uploadImage(input.image) : null

  const { data, error } = await supabase
    .from('products')
    .insert({
      category_id: input.category_id,
      sku: input.sku?.trim() || generateSku(),
      barcode: input.barcode?.trim() || null,
      name: input.name,
      description: input.description || null,
      brand: input.brand || null,
      purchase_price: input.purchase_price,
      selling_price: input.selling_price,
      unit: input.unit || 'pcs',
      stock_quantity: input.stock_quantity,
      minimum_stock: input.minimum_stock,
      image_path: imagePath,
      is_active: input.is_active,
    })
    .select('*, category:categories(*)')
    .single()

  if (error) {
    if (imagePath) {
      await removeImage(imagePath)
    }
    throw error
  }

  return mapProduct(data)
}

export async function updateProduct(id: number, input: ProductInput): Promise<Product> {
  const { data: existing } = await supabase
    .from('products')
    .select('image_path')
    .eq('id', id)
    .maybeSingle()

  const newImagePath = input.image ? await uploadImage(input.image) : undefined
  const sku = input.sku?.trim()

  const payload: DbRow = {
    category_id: input.category_id,
    barcode: input.barcode?.trim() || null,
    name: input.name,
    description: input.description || null,
    brand: input.brand || null,
    purchase_price: input.purchase_price,
    selling_price: input.selling_price,
    unit: input.unit || 'pcs',
    stock_quantity: input.stock_quantity,
    minimum_stock: input.minimum_stock,
    is_active: input.is_active,
  }

  if (sku) {
    payload.sku = sku
  }

  if (newImagePath) {
    payload.image_path = newImagePath
  }

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', id)
    .select('*, category:categories(*)')
    .single()

  if (error) {
    if (newImagePath) {
      await removeImage(newImagePath)
    }
    throw error
  }

  if (newImagePath && existing?.image_path) {
    await removeImage(existing.image_path)
  }

  return mapProduct(data)
}

export async function deleteProduct(id: number): Promise<void> {
  const { data: existing } = await supabase
    .from('products')
    .select('image_path')
    .eq('id', id)
    .maybeSingle()

  const { error } = await supabase.from('products').delete().eq('id', id)

  if (error) {
    throw error
  }

  if (existing?.image_path) {
    await removeImage(existing.image_path)
  }
}

export async function listStockMovements(
  filters: StockMovementFilters,
): Promise<Paginated<StockMovement>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page ?? 20)

  let query = supabase
    .from('stock_movements')
    .select('*, product:products(name), user:profiles(name)', { count: 'exact' })

  if (filters.product_id) {
    query = query.eq('product_id', filters.product_id)
  }

  if (filters.movement_type) {
    query = query.eq('movement_type', filters.movement_type)
  }

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapStockMovement(row)),
    count,
    page,
    perPage,
  )
}

export async function createStockMovement(input: {
  product_id: number
  movement_type: 'masuk' | 'keluar' | 'penyesuaian'
  quantity: number
  reason: string
}): Promise<StockMovement> {
  const { data: movementId, error } = await supabase.rpc('record_stock_movement', {
    p_product_id: input.product_id,
    p_movement_type: input.movement_type,
    p_quantity: input.quantity,
    p_reason: input.reason,
  })

  if (error) {
    throw error
  }

  const { data, error: fetchError } = await supabase
    .from('stock_movements')
    .select('*, product:products(name), user:profiles(name)')
    .eq('id', movementId)
    .single()

  if (fetchError) {
    throw fetchError
  }

  return mapStockMovement(data)
}
