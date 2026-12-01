import { buildPaginated, mapSale, mapSaleItem, pageRange } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { Paginated, PaymentMethod, Sale } from '../../types'

export interface SaleFilters {
  search?: string
  date?: string
  page?: number
  per_page?: number
}

export interface SaleItemInput {
  product_id: number
  quantity: number
}

export interface SaleInput {
  customer_name?: string
  discount: number
  paid_amount: number
  payment_method: PaymentMethod
  items: SaleItemInput[]
}

function sanitizeSearch(value: string): string {
  return value.replace(/[%,()*]/g, ' ').trim()
}

export async function listSales(filters: SaleFilters): Promise<Paginated<Sale>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase
    .from('sales')
    .select('*, user:profiles(name), item_count:sale_items(count)', { count: 'exact' })

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(`invoice_number.ilike.%${term}%,customer_name.ilike.%${term}%`)
  }

  if (filters.date) {
    const start = new Date(`${filters.date}T00:00:00`)
    const end = new Date(`${filters.date}T00:00:00`)
    end.setDate(end.getDate() + 1)

    query = query
      .gte('created_at', start.toISOString())
      .lt('created_at', end.toISOString())
  }

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapSale(row)),
    count,
    page,
    perPage,
  )
}

export async function getSale(id: number): Promise<Sale> {
  const { data, error } = await supabase
    .from('sales')
    .select('*, user:profiles(name)')
    .eq('id', id)
    .single()

  if (error) {
    throw error
  }

  const { data: itemRows, error: itemsError } = await supabase
    .from('sale_items')
    .select('*')
    .eq('sale_id', id)
    .order('id', { ascending: true })

  if (itemsError) {
    throw itemsError
  }

  return mapSale(data, ((itemRows ?? []) as DbRow[]).map((row) => mapSaleItem(row)))
}

export async function createSale(input: SaleInput): Promise<Sale> {
  const { data: saleId, error } = await supabase.rpc('create_sale', {
    payload: input,
  })

  if (error) {
    throw error
  }

  return getSale(Number(saleId))
}
