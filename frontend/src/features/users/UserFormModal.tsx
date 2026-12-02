import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { isValidEmail } from '../../lib/utils'
import type { ManagedRole, ManagedUser, RoleSlug } from '../../types'
import type { UserInput } from './api'

interface UserFormModalProps {
  open: boolean
  user: ManagedUser | null
  actorRole: RoleSlug | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (input: UserInput) => void
}

export function UserFormModal({
  open,
  user,
  actorRole,
  submitting,
  error,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<ManagedRole>('cashier')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isOwner = actorRole === 'owner'
  const isEditing = user !== null

  useEffect(() => {
    if (!open) {
      return
    }

    setName(user?.name ?? '')
    setUsername(user?.username ?? '')
    setEmail(user?.email ?? '')
    setPhone(user?.phone ?? '')
    setPassword('')
    setRole(user && user.role_slug !== 'owner' ? user.role_slug : 'cashier')
    setErrors({})
  }, [open, user])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}
    const cleanName = name.trim()
    const cleanUsername = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()

    if (cleanName.length < 2) {
      nextErrors.name = 'Nama lengkap minimal 2 karakter.'
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      nextErrors.username = 'Username harus 3–30 karakter.'
    } else if (!/^[a-z0-9._-]+$/.test(cleanUsername)) {
      nextErrors.username = 'Gunakan huruf kecil, angka, titik, garis bawah, atau strip.'
    }

    if (!isValidEmail(cleanEmail)) {
      nextErrors.email = 'Format email tidak valid.'
    }

    if (!isEditing && password.length < 6) {
      nextErrors.password = 'Password minimal 6 karakter.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSubmit({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      role_slug: isOwner ? role : 'cashier',
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Pengguna' : 'Tambah Pengguna'}
      description={
        isOwner
          ? 'Buat akun Admin atau Kasir. Akun Owner tidak dapat ditambahkan dari sini.'
          : 'Buat atau perbarui akun Kasir. Perubahan role hanya dapat dilakukan Owner.'
      }
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nama Lengkap"
            name="name"
            required
            minLength={2}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((prev) => ({ ...prev, name: '' }))
            }}
            error={errors.name}
            placeholder="Nama pengguna"
          />
          <Input
            label="Username"
            name="username"
            required
            minLength={3}
            maxLength={30}
            value={username}
            onChange={(event) => {
              setUsername(event.target.value)
              setErrors((prev) => ({ ...prev, username: '' }))
            }}
            error={errors.username}
            placeholder="kasir2"
            hint="Huruf kecil, angka, titik, garis bawah, atau strip."
          />
          <Input
            label="Email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setErrors((prev) => ({ ...prev, email: '' }))
            }}
            error={errors.email}
            placeholder="kasir2@damastore.test"
          />
          <Input
            label="Telepon"
            name="phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0812-3456-7890"
          />
        </div>

        {!isEditing && (
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setErrors((prev) => ({ ...prev, password: '' }))
            }}
            error={errors.password}
            placeholder="Minimal 6 karakter"
            hint="Pengguna dapat langsung login dengan username atau email ini."
          />
        )}

        <Select
          label="Role"
          name="role_slug"
          value={isOwner ? role : 'cashier'}
          disabled={!isOwner}
          onChange={(event) => setRole(event.target.value as ManagedRole)}
          hint={
            isOwner
              ? 'Owner dapat mengubah role antara Admin dan Kasir.'
              : 'Admin hanya dapat mengelola akun Kasir.'
          }
        >
          <option value="cashier">Kasir</option>
          {isOwner && <option value="admin">Admin</option>}
        </Select>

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
