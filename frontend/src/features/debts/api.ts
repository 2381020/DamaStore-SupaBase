import { api } from '../../lib/api'
import type { CustomerDebt, DebtStatus, DebtType, Paginated, ResourceResponse } from '../../types'

export interface DebtFilters {
  search?: string
  type?: DebtType | ''
  status?: DebtStatus | ''
  page?: number
  per_page?: number
}

export interface DebtInput {
  customer_name: string
  phone?: string
  type: DebtType
  amount: number
  paid_amount: number
  due_date?: string
  notes?: string
}

export async function listDebts(filters: DebtFilters): Promise<Paginated<CustomerDebt>> {
  const params: Record<string, string | number> = {}

  if (filters.search) params.search = filters.search
  if (filters.type) params.type = filters.type
  if (filters.status) params.status = filters.status
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const { data } = await api.get<Paginated<CustomerDebt>>('/debts', { params })
  return data
}

export async function createDebt(input: DebtInput): Promise<CustomerDebt> {
  const { data } = await api.post<ResourceResponse<CustomerDebt>>('/debts', input)
  return data.data
}

export async function updateDebt(id: number, input: Partial<DebtInput>): Promise<CustomerDebt> {
  const { data } = await api.put<ResourceResponse<CustomerDebt>>(`/debts/${id}`, input)
  return data.data
}

export async function deleteDebt(id: number): Promise<void> {
  await api.delete(`/debts/${id}`)
}
