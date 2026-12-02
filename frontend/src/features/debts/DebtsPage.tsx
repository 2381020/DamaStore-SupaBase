import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HandCoins, Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react'
import { apiErrorMessage } from '../../lib/api'
import { formatCurrency } from '../../lib/utils'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import type { CustomerDebt, DebtStatus, DebtType } from '../../types'
import { createDebt, deleteDebt, listDebts, updateDebt } from './api'
import type { DebtInput } from './api'

const statusLabels: Record<DebtStatus, string> = {
  open: 'Belum Dibayar',
  partial: 'Dibayar Sebagian',
  paid: 'Lunas',
}

const statusTones: Record<DebtStatus, 'danger' | 'warning' | 'success'> = {
  open: 'danger',
  partial: 'warning',
  paid: 'success',
}

const typeLabels: Record<DebtType, string> = {
  piutang: 'Piutang Pelanggan',
  utang: 'Utang Toko',
}

interface DebtFormState {
  customer_name: string
  phone: string
  type: DebtType
  amount: string
  paid_amount: string
  due_date: string
  notes: string
}

const emptyForm: DebtFormState = {
  customer_name: '',
  phone: '',
  type: 'piutang',
  amount: '',
  paid_amount: '0',
  due_date: '',
  notes: '',
}

export function DebtsPage() {
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<DebtType | ''>('')
  const [statusFilter, setStatusFilter] = useState<DebtStatus | ''>('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CustomerDebt | null>(null)
  const [form, setForm] = useState<DebtFormState>(emptyForm)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['debts', { search, typeFilter, statusFilter, page }],
    queryFn: () =>
      listDebts({
        search,
        type: typeFilter,
        status: statusFilter,
        page,
      }),
  })

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['debts'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: (input: DebtInput) =>
      editing ? updateDebt(editing.id, input) : createDebt(input),
    onSuccess: () => {
      invalidate()
      success(editing ? 'Catatan berhasil diperbarui.' : 'Catatan berhasil ditambahkan.')
      closeModal()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setFormError(message)
      toastError(message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDebt(id),
    onSuccess: () => {
      setActionError(null)
      invalidate()
      success('Catatan berhasil dihapus.')
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setActionError(message)
      toastError(message)
    },
  })

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setFormErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(debt: CustomerDebt) {
    setEditing(debt)
    setForm({
      customer_name: debt.customer_name,
      phone: debt.phone ?? '',
      type: debt.type,
      amount: debt.amount,
      paid_amount: debt.paid_amount,
      due_date: debt.due_date ?? '',
      notes: debt.notes ?? '',
    })
    setFormErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditing(null)
    setForm(emptyForm)
    setFormErrors({})
    setFormError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const nextErrors: Record<string, string> = {}
    const amount = Number(form.amount)
    const paidAmount = Number(form.paid_amount)

    if (!form.customer_name.trim()) {
      nextErrors.customer_name = 'Nama pelanggan wajib diisi.'
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      nextErrors.amount = 'Total harus lebih besar dari 0.'
    }

    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      nextErrors.paid_amount = 'Jumlah dibayar tidak boleh negatif.'
    } else if (Number.isFinite(amount) && paidAmount > amount) {
      nextErrors.paid_amount = 'Jumlah dibayar tidak boleh melebihi total.'
    }

    setFormErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    saveMutation.mutate({
      customer_name: form.customer_name,
      phone: form.phone || undefined,
      type: form.type,
      amount,
      paid_amount: paidAmount,
      due_date: form.due_date || undefined,
      notes: form.notes || undefined,
    })
  }

  function handleDelete(debt: CustomerDebt) {
    if (window.confirm(`Hapus catatan ${typeLabels[debt.type].toLowerCase()} "${debt.customer_name}"?`)) {
      deleteMutation.mutate(debt.id)
    }
  }

  const totals = (data?.data ?? []).reduce(
    (acc, debt) => {
      if (debt.type === 'piutang') {
        acc.receivable += debt.outstanding
      } else {
        acc.payable += debt.outstanding
      }
      return acc
    },
    { receivable: 0, payable: 0 },
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Utang Piutang Pelanggan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola dan pantau utang serta piutang pelanggan toko.
          </p>
        </div>
        <Button className="w-full sm:w-auto" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Tambah Catatan
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Piutang Belum Tertagih (halaman ini)</p>
            <p className="text-lg font-bold text-slate-900">{formatCurrency(totals.receivable)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <HandCoins className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Utang Toko (halaman ini)</p>
            <p className="text-lg font-bold text-slate-900">{formatCurrency(totals.payable)}</p>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Cari pelanggan"
            name="search"
            placeholder="Nama atau telepon…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
          <Select
            label="Jenis"
            name="type"
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value as DebtType | '')
              setPage(1)
            }}
          >
            <option value="">Semua jenis</option>
            <option value="piutang">Piutang Pelanggan</option>
            <option value="utang">Utang Toko</option>
          </Select>
          <Select
            label="Status"
            name="status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as DebtStatus | '')
              setPage(1)
            }}
          >
            <option value="">Semua status</option>
            <option value="open">Belum Dibayar</option>
            <option value="partial">Dibayar Sebagian</option>
            <option value="paid">Lunas</option>
          </Select>
          <div className="flex items-end gap-2 pb-2 text-sm text-slate-500">
            <Search className="mb-1 h-4 w-4" />
            <span className="mb-0.5">{data?.meta.total ?? 0} catatan</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-slate-500">
            <Spinner /> Memuat catatan…
          </div>
        ) : isError ? (
          <div className="px-4 py-10 text-sm text-red-600">{apiErrorMessage(error)}</div>
        ) : data && data.data.length === 0 ? (
          <EmptyState
            icon={<HandCoins className="h-9 w-9" />}
            title="Belum ada catatan utang piutang"
            description="Tambahkan catatan piutang pelanggan atau utang toko untuk mulai memantau."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah Catatan
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto px-4 pb-4 sm:px-0 sm:pb-0">
            <table className="table-stack min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Jenis</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Dibayar</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                  <th className="px-4 py-3 font-semibold">Jatuh Tempo</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data.map((debt) => (
                  <tr key={debt.id} className="hover:bg-slate-50/60">
                    <td data-label="Pelanggan" className="px-4 py-3">
                      <p className="font-medium text-slate-800">{debt.customer_name}</p>
                      <p className="text-xs text-slate-500">{debt.phone || 'Tanpa telepon'}</p>
                    </td>
                    <td data-label="Jenis" className="px-4 py-3">
                      <Badge tone={debt.type === 'piutang' ? 'info' : 'neutral'}>
                        {typeLabels[debt.type]}
                      </Badge>
                    </td>
                    <td data-label="Total" className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(debt.amount)}
                    </td>
                    <td data-label="Dibayar" className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(debt.paid_amount)}
                    </td>
                    <td data-label="Sisa" className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatCurrency(debt.outstanding)}
                    </td>
                    <td data-label="Jatuh Tempo" className="px-4 py-3 text-slate-600">
                      {debt.due_date ?? '-'}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge tone={statusTones[debt.status]}>{statusLabels[debt.status]}</Badge>
                    </td>
                    <td data-label="" className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(debt)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                          aria-label={`Edit ${debt.customer_name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(debt)}
                          disabled={deleteMutation.isPending}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          aria-label={`Hapus ${debt.customer_name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && <Pagination meta={data.meta} onPageChange={setPage} />}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Catatan Utang Piutang' : 'Tambah Catatan Utang Piutang'}
        description="Catat piutang pelanggan atau utang toko beserta pembayarannya."
        onClose={closeModal}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nama pelanggan"
              name="customer_name"
              required
              value={form.customer_name}
              onChange={(event) => {
                setForm({ ...form, customer_name: event.target.value })
                setFormErrors((prev) => ({ ...prev, customer_name: '' }))
              }}
              error={formErrors.customer_name}
            />
            <Input
              label="Telepon"
              name="phone"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
            <Select
              label="Jenis"
              name="type"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value as DebtType })}
            >
              <option value="piutang">Piutang Pelanggan</option>
              <option value="utang">Utang Toko</option>
            </Select>
            <Input
              label="Jatuh tempo"
              name="due_date"
              type="date"
              value={form.due_date}
              onChange={(event) => setForm({ ...form, due_date: event.target.value })}
            />
            <Input
              label="Total (Rp)"
              name="amount"
              type="number"
              min={0}
              step="0.01"
              required
              value={form.amount}
              onChange={(event) => {
                setForm({ ...form, amount: event.target.value })
                setFormErrors((prev) => ({ ...prev, amount: '' }))
              }}
              error={formErrors.amount}
            />
            <Input
              label="Sudah dibayar (Rp)"
              name="paid_amount"
              type="number"
              min={0}
              step="0.01"
              value={form.paid_amount}
              onChange={(event) => {
                setForm({ ...form, paid_amount: event.target.value })
                setFormErrors((prev) => ({ ...prev, paid_amount: '' }))
              }}
              error={formErrors.paid_amount}
            />
          </div>

          <Textarea
            label="Catatan"
            name="notes"
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={closeModal}>
              Batal
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
