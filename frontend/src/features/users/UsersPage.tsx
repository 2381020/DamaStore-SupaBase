import { useDeferredValue, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search, ShieldCheck, UserCheck, Users, UserX } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { cn, formatDateTime, initials } from '../../lib/utils'
import { isRoleSlug } from '../../lib/permissions'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { ManagedUser, RoleSlug } from '../../types'
import { useAuth } from '../auth/AuthContext'
import { createUser, listUsers, setUserActive, updateUser } from './api'
import type { UserInput } from './api'
import { UserFormModal } from './UserFormModal'

type StatusFilter = 'all' | 'active' | 'inactive'

const roleLabels: Record<RoleSlug, string> = {
  owner: 'Owner',
  admin: 'Admin',
  cashier: 'Kasir',
}

const roleTones: Record<RoleSlug, 'info' | 'warning' | 'neutral'> = {
  owner: 'info',
  admin: 'warning',
  cashier: 'neutral',
}

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const actorRole = isRoleSlug(currentUser?.role?.slug) ? currentUser.role.slug : null
  const isOwner = actorRole === 'owner'

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ManagedUser | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const deferredSearch = useDeferredValue(search)

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: listUsers,
  })

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data])

  const filtered = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase()

    return users.filter((user) => {
      const matchesTerm =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.username ?? '').toLowerCase().includes(term)

      const matchesStatus =
        status === 'all' || (status === 'active' ? user.is_active : !user.is_active)

      return matchesTerm && matchesStatus
    })
  }, [users, deferredSearch, status])

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['users'] })
  }

  const saveMutation = useMutation({
    mutationFn: (input: UserInput) =>
      editing ? updateUser(editing.id, input) : createUser(input),
    onSuccess: () => {
      invalidate()
      success(editing ? 'Pengguna berhasil diperbarui.' : 'Pengguna berhasil ditambahkan.')
      closeModal()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setUserActive(id, isActive),
    onSuccess: (_data, variables) => {
      setActionError(null)
      invalidate()
      success(variables.isActive ? 'Akun berhasil diaktifkan.' : 'Akun berhasil dinonaktifkan.')
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setActionError(message)
      toastError(message)
    },
  })

  function canManage(target: ManagedUser): boolean {
    if (actorRole === 'owner') {
      return target.role_slug !== 'owner'
    }

    if (actorRole === 'admin') {
      return target.role_slug === 'cashier'
    }

    return false
  }

  function canToggle(target: ManagedUser): boolean {
    if (!canManage(target)) {
      return false
    }

    if (target.is_active) {
      return true
    }

    return isOwner
  }

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(target: ManagedUser) {
    setEditing(target)
    setFormError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
    setFormError(null)
  }

  function handleToggle(target: ManagedUser) {
    const nextActive = !target.is_active
    const message = nextActive
      ? `Aktifkan kembali akun "${target.name}"?`
      : `Nonaktifkan akun "${target.name}"? Pengguna tidak akan bisa mengakses aplikasi.`

    if (window.confirm(message)) {
      toggleMutation.mutate({ id: target.id, isActive: nextActive })
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Pengguna</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isOwner
              ? 'Kelola akun Admin dan Kasir, termasuk role dan status aktifnya.'
              : 'Kelola akun Kasir toko: buat, edit, dan nonaktifkan.'}
          </p>
        </div>
        <Button className="w-full sm:w-auto" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Tambah Pengguna
        </Button>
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
              label="Cari pengguna"
              name="search"
              placeholder="Nama, username, atau email…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="w-full sm:max-w-[180px]">
            <Select
              label="Status"
              name="status"
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
            >
              <option value="all">Semua</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </div>
          <div className="flex items-center gap-2 pb-2 text-sm text-slate-500">
            <Search className="h-4 w-4" />
            {usersQuery.isFetching ? 'Memuat…' : `${filtered.length} pengguna`}
          </div>
        </div>

        {usersQuery.isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat pengguna…
          </div>
        ) : usersQuery.isError ? (
          <div className="px-4 py-10 text-sm text-red-600">
            {apiErrorMessage(usersQuery.error)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-9 w-9" />}
            title="Tidak ada pengguna"
            description={
              users.length === 0
                ? 'Tambahkan akun Admin atau Kasir untuk mulai bekerja.'
                : 'Coba ubah kata kunci atau filter status.'
            }
            action={
              users.length === 0 ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Tambah Pengguna
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pengguna</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Login Terakhir</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((target) => {
                  const manageable = canManage(target)
                  const toggleAllowed = canToggle(target)

                  return (
                    <tr key={target.id} className="hover:bg-slate-50/60">
                      <td data-label="Pengguna" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                            {initials(target.name || '?')}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">{target.name}</p>
                            <p className="truncate text-xs text-slate-500">
                              {target.username ? `@${target.username} · ` : ''}
                              {target.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Role" className="px-4 py-3">
                        <Badge tone={roleTones[target.role_slug]}>
                          {roleLabels[target.role_slug]}
                        </Badge>
                      </td>
                      <td data-label="Status" className="px-4 py-3">
                        <Badge tone={target.is_active ? 'success' : 'neutral'}>
                          {target.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td data-label="Login Terakhir" className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(target.last_login_at)}
                      </td>
                      <td data-label="" className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {manageable ? (
                            <button
                              type="button"
                              onClick={() => openEdit(target)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                              aria-label={`Edit ${target.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : (
                            <ShieldCheck className="mt-1.5 h-4 w-4 text-slate-300" aria-hidden="true" />
                          )}

                          {toggleAllowed && (
                            <button
                              type="button"
                              onClick={() => handleToggle(target)}
                              disabled={toggleMutation.isPending}
                              className={cn(
                                'rounded-lg p-1.5 text-slate-400 transition',
                                target.is_active
                                  ? 'hover:bg-red-50 hover:text-red-600'
                                  : 'hover:bg-emerald-50 hover:text-emerald-600',
                                toggleMutation.isPending && 'opacity-50',
                              )}
                              aria-label={
                                target.is_active
                                  ? `Nonaktifkan ${target.name}`
                                  : `Aktifkan ${target.name}`
                              }
                              title={
                                target.is_active ? 'Nonaktifkan akun' : 'Aktifkan akun'
                              }
                            >
                              {target.is_active ? (
                                <UserX className="h-4 w-4" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UserFormModal
        open={modalOpen}
        user={editing}
        actorRole={actorRole}
        submitting={saveMutation.isPending}
        error={formError}
        onClose={closeModal}
        onSubmit={(input) => saveMutation.mutate(input)}
      />
    </div>
  )
}
