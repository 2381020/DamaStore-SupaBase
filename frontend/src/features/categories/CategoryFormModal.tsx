import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import type { Category } from '../../types'
import type { CategoryInput } from './api'

interface CategoryFormModalProps {
  open: boolean
  category: Category | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: CategoryInput) => void
}

export function CategoryFormModal({
  open,
  category,
  submitting,
  error,
  onClose,
  onSubmit,
}: CategoryFormModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) {
      return
    }

    setName(category?.name ?? '')
    setDescription(category?.description ?? '')
    setIsActive(category?.is_active ?? true)
    setErrors({})
  }, [open, category])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}

    if (name.trim().length < 2) {
      nextErrors.name = 'Nama kategori minimal 2 karakter.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSubmit({
      name: name.trim(),
      description: description.trim(),
      is_active: isActive,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? 'Edit Kategori' : 'Tambah Kategori'}
      description="Slug akan dibuat otomatis dari nama kategori."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Nama Kategori"
          name="name"
          required
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setErrors((prev) => ({ ...prev, name: '' }))
          }}
          error={errors.name}
          placeholder="Contoh: Minuman"
        />

        <Textarea
          label="Deskripsi"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Deskripsi singkat kategori (opsional)"
        />

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          Kategori aktif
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
