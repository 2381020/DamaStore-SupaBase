import { buildPaginated, mapDebt, pageRange, toNumber } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { CustomerDebt, DebtStatus, DebtType, Paginated } from '../../types'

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

function sanitizeSearch(value: string): string {
  return value.replace(/[%,()*]/g, ' ').trim()
}

function normalizePaid(amount: number, paid: number): number {
  if (paid > amount) {
    throw new Error('Jumlah pembayaran tidak boleh melebihi total utang/piutang.')
  }

  return Math.round(Math.max(paid, 0) * 100) / 100
}

export async function listDebts(filters: DebtFilters): Promise<Paginated<CustomerDebt>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase.from('customer_debts').select('*', { count: 'exact' })

  const term = filters.search ? sanitizeSearch(filters.search) : ''

  if (term) {
    query = query.or(`customer_name.ilike.%${term}%,phone.ilike.%${term}%`)
  }

  if (filters.type) {
    query = query.eq('type', filters.type)
  }

  if (filters.status) {
    query = query.eq('status', filters.status)
  }

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapDebt(row)),
    count,
    page,
    perPage,
  )
}

export async function createDebt(input: DebtInput): Promise<CustomerDebt> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const paidAmount = normalizePaid(input.amount, input.paid_amount)

  const { data, error } = await supabase
    .from('customer_debts')
    .insert({
      customer_name: input.customer_name,
      phone: input.phone || null,
      type: input.type,
      amount: input.amount,
      paid_amount: paidAmount,
      due_date: input.due_date || null,
      notes: input.notes || null,
      user_id: user?.id ?? null,
    })
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapDebt(data)
}

export async function updateDebt(
  id: number,
  input: Partial<DebtInput>,
): Promise<CustomerDebt> {
  const { data: existing, error: existingError } = await supabase
    .from('customer_debts')
    .select('amount, paid_amount')
    .eq('id', id)
    .single()

  if (existingError) {
    throw existingError
  }

  const amount = input.amount ?? toNumber(existing.amount)
  const paid = input.paid_amount ?? toNumber(existing.paid_amount)

  const payload: DbRow = {}

  if (input.customer_name !== undefined) payload.customer_name = input.customer_name
  if (input.phone !== undefined) payload.phone = input.phone || null
  if (input.type !== undefined) payload.type = input.type
  if (input.amount !== undefined) payload.amount = input.amount
  if (input.paid_amount !== undefined) payload.paid_amount = normalizePaid(amount, paid)
  if (input.due_date !== undefined) payload.due_date = input.due_date || null
  if (input.notes !== undefined) payload.notes = input.notes || null

  const { data, error } = await supabase
    .from('customer_debts')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapDebt(data)
}

export async function deleteDebt(id: number): Promise<void> {
  const { error } = await supabase.from('customer_debts').delete().eq('id', id)

  if (error) {
    throw error
  }
}
