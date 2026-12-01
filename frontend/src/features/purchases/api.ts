import { buildPaginated, mapPurchase, mapPurchaseItem, pageRange } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { Paginated, Purchase } from '../../types'

export interface PurchaseFilters {
  search?: string
  page?: number
  per_page?: number
}

export interface PurchaseItemInput {
  product_id: number
  quantity: number
  unit_cost?: number
}

export interface PurchaseInput {
  supplier_id?: number | null
  notes?: string
  purchased_at?: string
  items: PurchaseItemInput[]
}

function sanitizeSearch(value: string): string {
  return value.replace(/[%,()*]/g, ' ').trim()
}

export async function listPurchases(filters: PurchaseFilters): Promise<Paginated<Purchase>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase
    .from('purchases')
    .select('*, supplier:suppliers(name), user:profiles(name), item_count:purchase_items(count)', {
      count: 'exact',
    })

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(`invoice_number.ilike.%${term}%,notes.ilike.%${term}%`)
  }

  const { data, count, error } = await query
    .order('purchased_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapPurchase(row)),
    count,
    page,
    perPage,
  )
}

export async function createPurchase(input: PurchaseInput): Promise<Purchase> {
  const { data: purchaseId, error } = await supabase.rpc('create_purchase', {
    payload: input,
  })

  if (error) {
    throw error
  }

  return getPurchase(Number(purchaseId))
}

export async function getPurchase(id: number): Promise<Purchase> {
  const { data, error } = await supabase
    .from('purchases')
    .select('*, supplier:suppliers(name), user:profiles(name)')
    .eq('id', id)
    .single()

  if (error) {
    throw error
  }

  const { data: itemRows, error: itemsError } = await supabase
    .from('purchase_items')
    .select('*')
    .eq('purchase_id', id)
    .order('id', { ascending: true })

  if (itemsError) {
    throw itemsError
  }

  return mapPurchase(data, ((itemRows ?? []) as DbRow[]).map((row) => mapPurchaseItem(row)))
}
