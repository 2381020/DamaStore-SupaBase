import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiErrorMessage } from '../../lib/api'
import { formatNumber } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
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
  const [movementType, setMovementType] = useState<MovementType>('masuk')
  const [quantity, setQuantity] = useState('1')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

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
      onClose()
    },
    onError: (err) => setError(apiErrorMessage(err)),
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!product) {
      setError('Produk tidak dipilih.')
      return
    }

    if ((Number(quantity) || 0) < 1) {
      setError('Jumlah minimal 1.')
      return
    }

    if (reason.trim().length < 3) {
      setError('Alasan minimal 3 karakter.')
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
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}

        <Select
          label="Jenis pergerakan"
          name="movement_type"
          value={movementType}
          onChange={(event) => setMovementType(event.target.value as MovementType)}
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
          onChange={(event) => setQuantity(event.target.value)}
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
          onChange={(event) => setReason(event.target.value)}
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
