import { buildPaginated, mapCategory, pageRange } from '../../lib/db'
import type { DbRow } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import type { Category, Paginated } from '../../types'

export interface CategoryFilters {
  search?: string
  is_active?: boolean | ''
  page?: number
  per_page?: number
}

export interface CategoryInput {
  name: string
  description?: string
  is_active: boolean
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || `kategori-${Date.now().toString(36)}`
  let slug = root
  let suffix = 2

  for (;;) {
    const { data, error } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .maybeSingle()

    if (error) {
      throw error
    }

    if (!data) {
      return slug
    }

    slug = `${root}-${suffix}`
    suffix += 1
  }
}

export async function listCategories(filters: CategoryFilters): Promise<Paginated<Category>> {
  const { from, to, page, perPage } = pageRange(filters.page, filters.per_page)

  let query = supabase
    .from('categories')
    .select('*, products:products(count)', { count: 'exact' })

  if (filters.search) {
    query = query.ilike('name', `%${filters.search}%`)
  }

  if (filters.is_active !== undefined && filters.is_active !== '') {
    query = query.eq('is_active', filters.is_active)
  }

  const { data, count, error } = await query.order('name', { ascending: true }).range(from, to)

  if (error) {
    throw error
  }

  return buildPaginated(
    ((data ?? []) as DbRow[]).map((row) => mapCategory(row)),
    count,
    page,
    perPage,
  )
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const slug = await uniqueSlug(input.name)

  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: input.name,
      slug,
      description: input.description || null,
      is_active: input.is_active,
    })
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapCategory(data, 0)
}

export async function updateCategory(id: number, input: CategoryInput): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update({
      name: input.name,
      description: input.description || null,
      is_active: input.is_active,
    })
    .eq('id', id)
    .select('*, products:products(count)')
    .single()

  if (error) {
    throw error
  }

  return mapCategory(data)
}

export async function deleteCategory(id: number): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)

  if (error) {
    throw error
  }
}
