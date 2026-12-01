import { api } from '../../lib/api'
import type { Paginated, Purchase, ResourceResponse } from '../../types'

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

export async function listPurchases(filters: PurchaseFilters): Promise<Paginated<Purchase>> {
  const params: Record<string, string | number> = {}

  if (filters.search) params.search = filters.search
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const { data } = await api.get<Paginated<Purchase>>('/purchases', { params })
  return data
}

export async function createPurchase(input: PurchaseInput): Promise<Purchase> {
  const { data } = await api.post<ResourceResponse<Purchase>>('/purchases', input)
  return data.data
}

export async function getPurchase(id: number): Promise<Purchase> {
  const { data } = await api.get<ResourceResponse<Purchase>>(`/purchases/${id}`)
  return data.data
}
