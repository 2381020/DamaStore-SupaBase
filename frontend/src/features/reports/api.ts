import { toNumber } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { ReportDailyPoint, ReportSummary, ReportTopProduct } from '../../types'

export interface ReportParams {
  period: 'weekly' | 'monthly'
  date: string
}

function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dayLabel(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(date)
}

function fullLabel(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function periodRange(period: 'weekly' | 'monthly', date: string) {
  const base = date ? new Date(`${date}T00:00:00`) : new Date()

  if (period === 'weekly') {
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate())
    const day = start.getDay()
    const diff = (day + 6) % 7
    start.setDate(start.getDate() - diff)

    const endExclusive = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
    return { start, endExclusive }
  }

  const start = new Date(base.getFullYear(), base.getMonth(), 1)
  const endExclusive = new Date(base.getFullYear(), base.getMonth() + 1, 1)
  return { start, endExclusive }
}

export async function fetchReport(params: ReportParams): Promise<ReportSummary> {
  const period = params.period === 'monthly' ? 'monthly' : 'weekly'
  const { start, endExclusive } = periodRange(period, params.date)
  const endInclusive = new Date(endExclusive.getTime() - 24 * 60 * 60 * 1000)

  const { data: salesRows, error: salesError } = await supabase
    .from('sales')
    .select('id, total, created_at')
    .gte('created_at', start.toISOString())
    .lt('created_at', endExclusive.toISOString())

  if (salesError) {
    throw salesError
  }

  const sales = (salesRows ?? []) as DbRow[]
  const saleIds = sales.map((row) => toNumber(row.id))

  let saleItems: DbRow[] = []

  if (saleIds.length > 0) {
    const { data: itemRows, error: itemsError } = await supabase
      .from('sale_items')
      .select('sale_id, product_name, quantity, subtotal')
      .in('sale_id', saleIds)

    if (itemsError) {
      throw itemsError
    }

    saleItems = (itemRows ?? []) as DbRow[]
  }

  const { data: purchaseRows, error: purchaseError } = await supabase
    .from('purchases')
    .select('total')
    .gte('purchased_at', localDateKey(start))
    .lte('purchased_at', localDateKey(endInclusive))

  if (purchaseError) {
    throw purchaseError
  }

  const purchases = (purchaseRows ?? []) as DbRow[]

  const totalRevenue = sales.reduce((total, row) => total + toNumber(row.total), 0)
  const transactions = sales.length
  const itemsSold = saleItems.reduce((total, row) => total + toNumber(row.quantity), 0)

  const dailyMap = new Map<string, ReportDailyPoint>()
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate())

  while (cursor.getTime() < endExclusive.getTime()) {
    const key = localDateKey(cursor)
    dailyMap.set(key, {
      date: key,
      label: dayLabel(cursor),
      revenue: 0,
      transactions: 0,
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  for (const sale of sales) {
    const key = localDateKey(new Date(sale.created_at))
    const point = dailyMap.get(key)

    if (!point) {
      continue
    }

    point.revenue += toNumber(sale.total)
    point.transactions += 1
  }

  const productMap = new Map<string, ReportTopProduct>()

  for (const item of saleItems) {
    const name = String(item.product_name ?? '-')
    const existing = productMap.get(name) ?? { product_name: name, quantity: 0, revenue: 0 }
    existing.quantity += toNumber(item.quantity)
    existing.revenue += toNumber(item.subtotal)
    productMap.set(name, existing)
  }

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 8)

  return {
    period,
    range: {
      start: localDateKey(start),
      end: localDateKey(endInclusive),
      label: `${fullLabel(start)} - ${fullLabel(endInclusive)}`,
    },
    sales: {
      total_revenue: Math.round(totalRevenue * 100) / 100,
      transactions,
      items_sold: itemsSold,
      average_transaction:
        transactions > 0 ? Math.round((totalRevenue / transactions) * 100) / 100 : 0,
    },
    purchases: {
      total_spent: Math.round(purchases.reduce((total, row) => total + toNumber(row.total), 0) * 100) / 100,
      purchases_count: purchases.length,
    },
    daily: Array.from(dailyMap.values()),
    top_products: topProducts,
  }
}
