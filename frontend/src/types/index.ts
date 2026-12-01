export type RoleSlug = 'owner' | 'admin' | 'cashier'

export interface Role {
  id: number
  name: string
  slug: string
  description?: string | null
}

export interface User {
  id: string
  name: string
  username?: string | null
  email: string
  phone?: string | null
  is_active: boolean
  role?: Role | null
  last_login_at?: string | null
  created_at?: string
}

export type ManagedRole = 'admin' | 'cashier'

export interface ManagedUser {
  id: string
  name: string
  username: string | null
  email: string
  phone: string | null
  role_slug: RoleSlug
  is_active: boolean
  last_login_at: string | null
  created_at: string
}

export interface Category {
  id: number
  name: string
  slug: string
  description?: string | null
  is_active: boolean
  products_count?: number
  created_at: string
  updated_at: string
}

export interface Supplier {
  id: number
  name: string
  contact_person?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  notes?: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  sku: string
  barcode?: string | null
  name: string
  description?: string | null
  brand?: string | null
  purchase_price: string
  selling_price: string
  unit: string
  stock_quantity: number
  minimum_stock: number
  is_low_stock: boolean
  is_active: boolean
  image_url?: string | null
  category_id: number
  category?: Category
  created_at: string
  updated_at: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface Paginated<T> {
  data: T[]
  meta: PaginationMeta
  links: Record<string, string | null>
}

export interface DashboardStats {
  total_products: number
  low_stock_products: number
  out_of_stock_products: number
  total_categories?: number
  total_suppliers?: number
  inventory_value?: number
  today_sales?: number
  today_transactions?: number
  month_sales?: number
  outstanding_debts?: number
}

export interface DashboardData {
  role: string
  stats: DashboardStats
  low_stock_products?: Product[]
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ResourceResponse<T> {
  data: T
}

export interface StockMovement {
  id: number
  product_id: number
  movement_type: 'masuk' | 'keluar' | 'penyesuaian'
  quantity: number
  stock_before: number
  stock_after: number
  reason: string
  user_name: string
  created_at: string
}

export interface SaleItem {
  id: number
  product_id: number | null
  product_name: string
  unit: string
  unit_price: string
  quantity: number
  subtotal: string
}

export type PaymentMethod = 'cash' | 'transfer' | 'qris'

export interface Sale {
  id: number
  invoice_number: string
  customer_name?: string | null
  subtotal: string
  discount: string
  total: string
  paid_amount: string
  change_amount: string
  payment_method: PaymentMethod
  user_name: string
  items_count?: number
  items?: SaleItem[]
  created_at: string
}

export interface PurchaseItem {
  id: number
  product_id: number | null
  product_name: string
  unit: string
  unit_cost: string
  quantity: number
  subtotal: string
}

export interface Purchase {
  id: number
  invoice_number: string
  supplier_id?: number | null
  supplier_name?: string | null
  total: string
  notes?: string | null
  purchased_at: string
  user_name: string
  items_count?: number
  items?: PurchaseItem[]
  created_at: string
}

export type DebtType = 'piutang' | 'utang'
export type DebtStatus = 'open' | 'partial' | 'paid'

export interface CustomerDebt {
  id: number
  customer_name: string
  phone?: string | null
  type: DebtType
  amount: string
  paid_amount: string
  outstanding: number
  status: DebtStatus
  due_date?: string | null
  notes?: string | null
  created_at: string
}

export interface ReportDailyPoint {
  date: string
  label: string
  revenue: number
  transactions: number
}

export interface ReportTopProduct {
  product_name: string
  quantity: number
  revenue: number
}

export interface ReportSummary {
  period: 'weekly' | 'monthly'
  range: {
    start: string
    end: string
    label: string
  }
  sales: {
    total_revenue: number
    transactions: number
    items_sold: number
    average_transaction: number
  }
  purchases: {
    total_spent: number
    purchases_count: number
  }
  daily: ReportDailyPoint[]
  top_products: ReportTopProduct[]
}
