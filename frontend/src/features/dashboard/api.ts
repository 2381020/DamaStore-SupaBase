import { mapProduct, toNumber } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { DashboardData, DashboardStats, Product } from '../../types'

async function currentRole(): Promise<string | undefined> {
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError) {
    throw authError
  }

  if (!authData.user) {
    throw new Error('Sesi login tidak ditemukan.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('role:roles(slug)')
    .eq('id', authData.user.id)
    .single()

  if (error) {
    throw error
  }

  return (data?.role as { slug?: string } | null)?.slug
}

async function countRows(build: () => PromiseLike<{ count: number | null; error: unknown }>): Promise<number> {
  const { count, error } = await build()

  if (error) {
    throw error
  }

  return count ?? 0
}

function sumColumn(rows: DbRow[], column: string): number {
  return rows.reduce((total, row) => total + toNumber(row[column]), 0)
}

export async function fetchDashboard(): Promise<DashboardData> {
  const role = await currentRole()
  const isManagement = role === 'owner' || role === 'admin'
  const isOwner = role === 'owner'

  const stats: DashboardStats = {
    total_products: await countRows(async () =>
      supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),
    ),
    low_stock_products: await countRows(async () =>
      supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .eq('is_low_stock', true),
    ),
    out_of_stock_products: await countRows(async () =>
      supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .lte('stock_quantity', 0),
    ),
  }

  let lowStockProducts: Product[] | undefined

  if (isManagement) {
    const { data: inventoryRows, error: inventoryError } = await supabase
      .from('products')
      .select('stock_quantity, purchase_price')
      .eq('is_active', true)

    if (inventoryError) {
      throw inventoryError
    }

    stats.total_categories = await countRows(async () =>
      supabase
        .from('categories')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),
    )

    stats.total_suppliers = await countRows(async () =>
      supabase
        .from('suppliers')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),
    )

    stats.inventory_value = (inventoryRows ?? []).reduce(
      (total, row) => total + toNumber(row.stock_quantity) * toNumber(row.purchase_price),
      0,
    )

    const { data: lowStockRows, error: lowStockError } = await supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('is_active', true)
      .eq('is_low_stock', true)
      .order('stock_quantity', { ascending: true })
      .limit(5)

    if (lowStockError) {
      throw lowStockError
    }

    lowStockProducts = ((lowStockRows ?? []) as DbRow[]).map((row) => mapProduct(row))
  }

  if (isOwner) {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    const [todayResult, monthResult, debtResult] = await Promise.all([
      supabase
        .from('sales')
        .select('total')
        .gte('created_at', startOfToday.toISOString())
        .lt('created_at', startOfTomorrow.toISOString()),
      supabase
        .from('sales')
        .select('total')
        .gte('created_at', startOfMonth.toISOString())
        .lt('created_at', startOfNextMonth.toISOString()),
      supabase.from('customer_debts').select('amount, paid_amount').gt('outstanding', 0),
    ])

    if (todayResult.error) {
      throw todayResult.error
    }

    if (monthResult.error) {
      throw monthResult.error
    }

    if (debtResult.error) {
      throw debtResult.error
    }

    const todayRows = (todayResult.data ?? []) as DbRow[]
    const monthRows = (monthResult.data ?? []) as DbRow[]
    const debtRows = (debtResult.data ?? []) as DbRow[]

    stats.today_sales = sumColumn(todayRows, 'total')
    stats.today_transactions = todayRows.length
    stats.month_sales = sumColumn(monthRows, 'total')
    stats.outstanding_debts = debtRows.reduce(
      (total, row) => total + Math.max(0, toNumber(row.amount) - toNumber(row.paid_amount)),
      0,
    )
  }

  return {
    role: role ?? '',
    stats,
    low_stock_products: lowStockProducts,
  }
}
