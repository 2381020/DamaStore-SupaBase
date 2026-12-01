import { api } from '../../lib/api'
import type { Category, Paginated, ResourceResponse } from '../../types'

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

function buildParams(filters: CategoryFilters) {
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

export async function listCategories(filters: CategoryFilters): Promise<Paginated<Category>> {
  const { data } = await api.get<Paginated<Category>>('/categories', {
    params: buildParams(filters),
  })
  return data
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const { data } = await api.post<ResourceResponse<Category>>('/categories', input)
  return data.data
}

export async function updateCategory(id: number, input: CategoryInput): Promise<Category> {
  const { data } = await api.put<ResourceResponse<Category>>(`/categories/${id}`, input)
  return data.data
}

export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/categories/${id}`)
}
