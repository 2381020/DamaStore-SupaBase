import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Button } from './ui/Button'

export function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
        <Compass className="h-7 w-7" />
      </div>
      <div>
        <p className="text-3xl font-bold text-slate-800">404</p>
        <p className="mt-1 text-sm text-slate-500">Halaman yang Anda cari tidak ditemukan.</p>
      </div>
      <Link to="/dashboard">
        <Button variant="secondary">Kembali ke Dashboard</Button>
      </Link>
    </div>
  )
}
