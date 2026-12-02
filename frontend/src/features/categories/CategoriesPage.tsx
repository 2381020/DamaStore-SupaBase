import { useDeferredValue, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { cn, formatDateTime } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { Category } from '../../types'
import { useAuth } from '../auth/AuthContext'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from './api'
import type { CategoryInput } from './api'
import { CategoryFormModal } from './CategoryFormModal'

type StatusFilter = 'all' | 'active' | 'inactive'

export function CategoriesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const deferredSearch = useDeferredValue(search)
  const canManage = Boolean(user?.role && ['owner', 'admin'].includes(user.role.slug))

  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: ['categories', { search: deferredSearch, status, page }],
    queryFn: () =>
      listCategories({
        search: deferredSearch,
        is_active: status === 'all' ? '' : status === 'active',
        page,
      }),
  })

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['categories'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: (input: CategoryInput) =>
      editing ? updateCategory(editing.id, input) : createCategory(input),
    onSuccess: () => {
      invalidate()
      success(editing ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil ditambahkan.')
      closeModal()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: () => {
      setActionError(null)
      invalidate()
      success('Kategori berhasil dihapus.')
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setActionError(message)
      toastError(message)
    },
  })

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
    setFormError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
    setFormError(null)
  }

  function handleDelete(category: Category) {
    if (window.confirm(`Hapus kategori "${category.name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      deleteMutation.mutate(category.id)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kategori</h1>
          <p className="mt-1 text-sm text-slate-500">Kelompokkan produk berdasarkan kategori.</p>
        </div>
        {canManage && (
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah Kategori
          </Button>
        )}
      </div>

      {actionError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-xs">
            <Input
              label="Cari kategori"
              name="search"
              placeholder="Nama kategori…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="w-full sm:max-w-[180px]">
            <Select
              label="Status"
              name="status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as StatusFilter)
                setPage(1)
              }}
            >
              <option value="all">Semua</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </div>
          <div className="flex items-center gap-2 pb-2 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            {isFetching ? 'Memuat…' : `${data?.meta.total ?? 0} kategori`}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat kategori…
          </div>
        ) : isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(error)}</div>
        ) : data && data.data.length === 0 ? (
          <EmptyState
            icon={<Tags className="h-9 w-9" />}
            title="Belum ada kategori"
            description="Tambahkan kategori agar produk lebih terorganisir."
            action={
              canManage ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Kategori
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Produk</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Dibuat</th>
                  {canManage && <th className="px-4 py-3 text-right font-semibold">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data.map((category) => (
                  <tr key={category.id} className="hover:bg-slate-50/60">
                    <td data-label="Kategori" className="px-4 py-3">
                      <p className="font-medium text-slate-800">{category.name}</p>
                      <p className="text-xs text-slate-500">{category.slug}</p>
                    </td>
                    <td data-label="Produk" className="px-4 py-3 text-slate-600">
                      {category.products_count ?? 0}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge tone={category.is_active ? 'success' : 'neutral'}>
                        {category.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td data-label="Dibuat" className="px-4 py-3 text-slate-500">
                      {formatDateTime(category.created_at)}
                    </td>
                    {canManage && (
                      <td data-label="" className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(category)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                            aria-label={`Edit ${category.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(category)}
                            disabled={deleteMutation.isPending}
                            className={cn(
                              'rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600',
                              deleteMutation.isPending && 'opacity-50',
                            )}
                            aria-label={`Hapus ${category.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && <Pagination meta={data.meta} onPageChange={setPage} />}
      </div>

      <CategoryFormModal
        open={modalOpen}
        category={editing}
        submitting={saveMutation.isPending}
        error={formError}
        onClose={closeModal}
        onSubmit={(input) => saveMutation.mutate(input)}
      />
    </div>
  )
}
