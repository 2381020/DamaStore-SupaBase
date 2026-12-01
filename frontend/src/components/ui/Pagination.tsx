import type { PaginationMeta } from '../../types'
import { formatNumber } from '../../lib/utils'
import { Button } from './Button'

interface PaginationProps {
  meta: PaginationMeta
  onPageChange: (page: number) => void
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (meta.total === 0) {
    return null
  }

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row">
      <p className="text-sm text-slate-500">
        Menampilkan <span className="font-medium text-slate-700">{meta.from ?? 0}</span>–
        <span className="font-medium text-slate-700">{meta.to ?? 0}</span> dari{' '}
        <span className="font-medium text-slate-700">{formatNumber(meta.total)}</span> data
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.current_page <= 1}
          onClick={() => onPageChange(meta.current_page - 1)}
        >
          Sebelumnya
        </Button>
        <span className="text-sm text-slate-600">
          Halaman {meta.current_page} / {meta.last_page}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPageChange(meta.current_page + 1)}
        >
          Berikutnya
        </Button>
      </div>
    </div>
  )
}
