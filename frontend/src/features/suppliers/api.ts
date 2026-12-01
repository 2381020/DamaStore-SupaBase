import { buildPaginated, mapSupplier, pageRange } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { Paginated, Supplier } from '../../types'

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

function sanitizeSearch(value: string): string {
  return value.replace(/[%,()*]/g, ' ').trim()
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
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase.from('suppliers').select('*', { count: 'exact' })

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(
      `name.ilike.%${term}%,contact_person.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`,
    )
  }

  if (filters.is_active !== undefined && filters.is_active !== '') {
    query = query.eq('is_active', filters.is_active)
  }

  const { data, count, error } = await query.order('name', { ascending: true }).range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapSupplier(row)),
    count,
    page,
    perPage,
  )
}

export async function createSupplier(input: SupplierInput): Promise<Supplier> {
  const { data, error } = await supabase
    .from('suppliers')
    .insert(toPayload(input))
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapSupplier(data)
}

export async function updateSupplier(id: number, input: SupplierInput): Promise<Supplier> {
  const { data, error } = await supabase
    .from('suppliers')
    .update(toPayload(input))
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapSupplier(data)
}

export async function deleteSupplier(id: number): Promise<void> {
  const { error } = await supabase.from('suppliers').delete().eq('id', id)

  if (error) {
    throw error
  }
}
