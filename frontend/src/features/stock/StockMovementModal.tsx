import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiErrorMessage } from '../../lib/api'
import { formatNumber } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../components/ui/Toast'
import type { Product } from '../../types'
import { createStockMovement } from '../products/api'

type MovementType = 'masuk' | 'keluar' | 'penyesuaian'

interface StockMovementModalProps {
  open: boolean
  product: Product | null
  onClose: () => void
}

export function StockMovementModal({ open, product, onClose }: StockMovementModalProps) {
  const queryClient = useQueryClient()
  const { success, error: toastError } = useToast()
  const [movementType, setMovementType] = useState<MovementType>('masuk')
  const [quantity, setQuantity] = useState('1')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const mutation = useMutation({
    mutationFn: () =>
      createStockMovement({
        product_id: product?.id ?? 0,
        movement_type: movementType,
        quantity: Number(quantity) || 0,
        reason,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['stock'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setMovementType('masuk')
      setQuantity('1')
      setReason('')
      setError(null)
      setErrors({})
      success('Pergerakan stok berhasil disimpan.')
      onClose()
    },
    onError: (err) => {
      const message = apiErrorMessage(err)
      setError(message)
      toastError(message)
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const nextErrors: Record<string, string> = {}
    const amount = Number(quantity) || 0

    if (!product) {
      setError('Produk tidak dipilih.')
      return
    }

    if (movementType === 'penyesuaian') {
      if (!Number.isInteger(amount) || amount === 0) {
        nextErrors.quantity = 'Perubahan stok harus bilangan bulat dan tidak boleh 0.'
      }
    } else if (amount < 1) {
      nextErrors.quantity = 'Jumlah minimal 1.'
    }

    if (reason.trim().length < 3) {
      nextErrors.reason = 'Alasan minimal 3 karakter.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    mutation.mutate()
  }

  return (
    <Modal
      open={open}
      title="Kelola Ketersediaan Stok"
      description={product ? `${product.name} · stok saat ini ${formatNumber(product.stock_quantity)} ${product.unit}` : undefined}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}

        <Select
          label="Jenis pergerakan"
          name="movement_type"
          value={movementType}
          onChange={(event) => {
            setMovementType(event.target.value as MovementType)
            setErrors((prev) => ({ ...prev, quantity: '' }))
          }}
        >
          <option value="masuk">Stok Masuk</option>
          <option value="keluar">Stok Keluar</option>
          <option value="penyesuaian">Penyesuaian Stok</option>
        </Select>

        <Input
          label={movementType === 'penyesuaian' ? 'Perubahan stok (+/-)' : 'Jumlah'}
          name="quantity"
          type="number"
          min={movementType === 'penyesuaian' ? undefined : 1}
          required
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value)
            setErrors((prev) => ({ ...prev, quantity: '' }))
          }}
          error={errors.quantity}
          hint={
            movementType === 'penyesuaian'
              ? 'Gunakan angka positif untuk menambah dan negatif untuk mengurangi stok.'
              : undefined
          }
        />

        <Textarea
          label="Alasan"
          name="reason"
          required
          minLength={3}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value)
            setErrors((prev) => ({ ...prev, reason: '' }))
          }}
          error={errors.reason}
          placeholder="Contoh: restock dari supplier, barang rusak, penyesuaian opname…"
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Menyimpan…' : 'Simpan Pergerakan'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
