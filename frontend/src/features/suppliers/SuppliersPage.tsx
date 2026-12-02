import { useDeferredValue, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, Pencil, Phone, Plus, Search, Trash2, Truck } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { cn } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { Supplier } from '../../types'
import { useAuth } from '../auth/AuthContext'
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from './api'
import type { SupplierInput } from './api'
import { SupplierFormModal } from './SupplierFormModal'

type StatusFilter = 'all' | 'active' | 'inactive'

export function SuppliersPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const deferredSearch = useDeferredValue(search)
  const canManage = Boolean(user?.role && ['owner', 'admin'].includes(user.role.slug))

  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: ['suppliers', { search: deferredSearch, status, page }],
    queryFn: () =>
      listSuppliers({
        search: deferredSearch,
        is_active: status === 'all' ? '' : status === 'active',
        page,
      }),
  })

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['suppliers'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: (input: SupplierInput) =>
      editing ? updateSupplier(editing.id, input) : createSupplier(input),
    onSuccess: () => {
      invalidate()
      success(editing ? 'Supplier berhasil diperbarui.' : 'Supplier berhasil ditambahkan.')
      closeModal()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSupplier(id),
    onSuccess: () => {
      setActionError(null)
      invalidate()
      success('Supplier berhasil dihapus.')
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

  function openEdit(supplier: Supplier) {
    setEditing(supplier)
    setFormError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
    setFormError(null)
  }

  function handleDelete(supplier: Supplier) {
    if (window.confirm(`Hapus supplier "${supplier.name}"?`)) {
      deleteMutation.mutate(supplier.id)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Supplier</h1>
          <p className="mt-1 text-sm text-slate-500">Kelola data pemasok barang toko Anda.</p>
        </div>
        {canManage && (
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah Supplier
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
              label="Cari supplier"
              name="search"
              placeholder="Nama, kontak, telepon…"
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
            {isFetching ? 'Memuat…' : `${data?.meta.total ?? 0} supplier`}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat supplier…
          </div>
        ) : isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(error)}</div>
        ) : data && data.data.length === 0 ? (
          <EmptyState
            icon={<Truck className="h-9 w-9" />}
            title="Belum ada supplier"
            description="Tambahkan supplier untuk mempermudah proses pembelian."
            action={
              canManage ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Supplier
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Supplier</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold">Alamat</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {canManage && <th className="px-4 py-3 text-right font-semibold">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-slate-50/60">
                    <td data-label="Supplier" className="px-4 py-3">
                      <p className="font-medium text-slate-800">{supplier.name}</p>
                      <p className="text-xs text-slate-500">
                        {supplier.contact_person || 'Tanpa contact person'}
                      </p>
                    </td>
                    <td data-label="Kontak" className="px-4 py-3 text-slate-600">
                      <div className="flex flex-col gap-1">
                        {supplier.phone && (
                          <p className="flex items-center gap-1.5 text-xs">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {supplier.phone}
                          </p>
                        )}
                        {supplier.email && (
                          <p className="flex items-center gap-1.5 text-xs">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {supplier.email}
                          </p>
                        )}
                        {!supplier.phone && !supplier.email && (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </div>
                    </td>
                    <td data-label="Alamat" className="max-w-xs px-4 py-3 text-slate-600">
                      <p className="line-clamp-2 text-xs">{supplier.address || '-'}</p>
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge tone={supplier.is_active ? 'success' : 'neutral'}>
                        {supplier.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    {canManage && (
                      <td data-label="" className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(supplier)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                            aria-label={`Edit ${supplier.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(supplier)}
                            disabled={deleteMutation.isPending}
                            className={cn(
                              'rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600',
                              deleteMutation.isPending && 'opacity-50',
                            )}
                            aria-label={`Hapus ${supplier.name}`}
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

      <SupplierFormModal
        open={modalOpen}
        supplier={editing}
        submitting={saveMutation.isPending}
        error={formError}
        onClose={closeModal}
        onSubmit={(input) => saveMutation.mutate(input)}
      />
    </div>
  )
}
