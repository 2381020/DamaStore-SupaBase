import { api } from '../../lib/api'
import type { Paginated, ResourceResponse, Supplier } from '../../types'

export interface SupplierFilters {
  search?: string
  is_active?: boolean | ''
  page?: number
  per_page?: number
}

export interface SupplierInput {
  name: string
  contact_person?: string
  phone?: string
  email?: string
  address?: string
  notes?: string
  is_active: boolean
}

function buildParams(filters: SupplierFilters) {
  const params: Record<string, string | number | boolean> = {}

  if (filters.search) {
    params.search = filters.search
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

function toPayload(input: SupplierInput) {
  return {
    name: input.name,
    contact_person: input.contact_person || null,
    phone: input.phone || null,
    email: input.email || null,
    address: input.address || null,
    notes: input.notes || null,
    is_active: input.is_active,
  }
}

export async function listSuppliers(filters: SupplierFilters): Promise<Paginated<Supplier>> {
  const { data } = await api.get<Paginated<Supplier>>('/suppliers', {
    params: buildParams(filters),
  })
  return data
}

export async function createSupplier(input: SupplierInput): Promise<Supplier> {
  const { data } = await api.post<ResourceResponse<Supplier>>('/suppliers', toPayload(input))
  return data.data
}

export async function updateSupplier(id: number, input: SupplierInput): Promise<Supplier> {
  const { data } = await api.put<ResourceResponse<Supplier>>(
    `/suppliers/${id}`,
    toPayload(input),
  )
  return data.data
}

export async function deleteSupplier(id: number): Promise<void> {
  await api.delete(`/suppliers/${id}`)
}
