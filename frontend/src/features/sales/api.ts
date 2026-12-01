import { api } from '../../lib/api'
import type { Paginated, PaymentMethod, ResourceResponse, Sale } from '../../types'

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

export async function listSales(filters: SaleFilters): Promise<Paginated<Sale>> {
  const params: Record<string, string | number> = {}

  if (filters.search) params.search = filters.search
  if (filters.date) params.date = filters.date
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const { data } = await api.get<Paginated<Sale>>('/sales', { params })
  return data
}

export async function getSale(id: number): Promise<Sale> {
  const { data } = await api.get<ResourceResponse<Sale>>(`/sales/${id}`)
  return data.data
}

export async function createSale(input: SaleInput): Promise<Sale> {
  const { data } = await api.post<ResourceResponse<Sale>>('/sales', input)
  return data.data
}
