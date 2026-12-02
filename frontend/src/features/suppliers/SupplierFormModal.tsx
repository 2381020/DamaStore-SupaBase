import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { isValidEmail } from '../../lib/utils'
import type { Supplier } from '../../types'
import type { SupplierInput } from './api'

interface SupplierFormModalProps {
  open: boolean
  supplier: Supplier | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: SupplierInput) => void
}

export function SupplierFormModal({
  open,
  supplier,
  submitting,
  error,
  onClose,
  onSubmit,
}: SupplierFormModalProps) {
  const [name, setName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) {
      return
    }

    setName(supplier?.name ?? '')
    setContactPerson(supplier?.contact_person ?? '')
    setPhone(supplier?.phone ?? '')
    setEmail(supplier?.email ?? '')
    setAddress(supplier?.address ?? '')
    setNotes(supplier?.notes ?? '')
    setIsActive(supplier?.is_active ?? true)
    setErrors({})
  }, [open, supplier])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}

    if (name.trim().length < 2) {
      nextErrors.name = 'Nama supplier minimal 2 karakter.'
    }

    if (email.trim() && !isValidEmail(email)) {
      nextErrors.email = 'Format email tidak valid.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSubmit({
      name: name.trim(),
      contact_person: contactPerson.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      notes: notes.trim(),
      is_active: isActive,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={supplier ? 'Edit Supplier' : 'Tambah Supplier'}
      description="Simpan informasi kontak supplier untuk kebutuhan pembelian."
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nama Supplier"
            name="name"
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((prev) => ({ ...prev, name: '' }))
            }}
            error={errors.name}
            placeholder="PT Sumber Makmur"
          />
          <Input
            label="Contact Person"
            name="contact_person"
            value={contactPerson}
            onChange={(event) => setContactPerson(event.target.value)}
            placeholder="Nama PIC"
          />
          <Input
            label="Telepon"
            name="phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="021-123456"
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setErrors((prev) => ({ ...prev, email: '' }))
            }}
            error={errors.email}
            placeholder="sales@supplier.test"
          />
        </div>

        <Textarea
          label="Alamat"
          name="address"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Alamat lengkap supplier"
        />

        <Textarea
          label="Catatan"
          name="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Catatan tambahan (opsional)"
        />

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Supplier aktif
        </label>

        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
