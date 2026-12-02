import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, CircleAlert, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '../../lib/utils'

type ToastTone = 'success' | 'error' | 'warning' | 'info'

interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  message?: string
}

interface ToastOptions {
  title?: string
  duration?: number
}

interface ToastContextValue {
  notify: (tone: ToastTone, message: string, options?: ToastOptions) => void
  success: (message: string, options?: ToastOptions) => void
  error: (message: string, options?: ToastOptions) => void
  warning: (message: string, options?: ToastOptions) => void
  info: (message: string, options?: ToastOptions) => void
  dismiss: (id: number) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const defaultTitles: Record<ToastTone, string> = {
  success: 'Berhasil',
  error: 'Terjadi kesalahan',
  warning: 'Perhatian',
  info: 'Informasi',
}

const toneStyles: Record<ToastTone, string> = {
  success: 'border-emerald-200 bg-white text-slate-800',
  error: 'border-red-200 bg-white text-slate-800',
  warning: 'border-amber-200 bg-white text-slate-800',
  info: 'border-sky-200 bg-white text-slate-800',
}

const toneIconStyles: Record<ToastTone, string> = {
  success: 'bg-emerald-50 text-emerald-600',
  error: 'bg-red-50 text-red-600',
  warning: 'bg-amber-50 text-amber-600',
  info: 'bg-sky-50 text-sky-600',
}

const toneIcons = {
  success: CheckCircle2,
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
} as const

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const idRef = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (tone: ToastTone, message: string, options?: ToastOptions) => {
      idRef.current += 1
      const id = idRef.current
      const item: ToastItem = {
        id,
        tone,
        title: options?.title ?? defaultTitles[tone],
        message,
      }

      setToasts((prev) => [...prev.slice(-4), item])

      const duration = options?.duration ?? (tone === 'error' ? 6000 : 4000)
      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration)
        timers.current.set(id, timer)
      }
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current

    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  const value = useMemo<ToastContextValue>(
    () => ({
      notify,
      success: (message, options) => notify('success', message, options),
      error: (message, options) => notify('error', message, options),
      warning: (message, options) => notify('warning', message, options),
      info: (message, options) => notify('info', message, options),
      dismiss,
    }),
    [dismiss, notify],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-stretch gap-2 p-3 sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-4 sm:w-full sm:max-w-sm sm:items-end sm:p-0">
          {toasts.map((toast) => {
            const Icon = toneIcons[toast.tone]
            return (
              <div
                key={toast.id}
                role="status"
                aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
                className={cn(
                  'toast-item pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5',
                  toneStyles[toast.tone],
                )}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    toneIconStyles[toast.tone],
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                  {toast.message && (
                    <p className="mt-0.5 text-sm leading-snug text-slate-600">{toast.message}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast harus digunakan di dalam ToastProvider.')
  }

  return context
}
