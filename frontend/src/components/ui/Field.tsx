import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '../../lib/utils'

interface FieldShellProps {
  label: string
  htmlFor?: string
  error?: string
  errorId?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}

function FieldShell({
  label,
  htmlFor,
  error,
  errorId,
  hint,
  required,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className={cn('text-sm font-medium', error ? 'text-red-700' : 'text-slate-700')}
      >
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="flex items-start gap-1 text-xs font-medium text-red-600">
          <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

const controlClasses =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-400 aria-invalid:bg-red-50/40 aria-invalid:focus:border-red-500 aria-invalid:focus:ring-red-100'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, required, className, id, ...rest }: InputProps) {
  const inputId = id ?? rest.name
  const errorId = error ? `${inputId}-error` : undefined
  return (
    <FieldShell
      label={label}
      htmlFor={inputId}
      error={error}
      errorId={errorId}
      hint={hint}
      required={required}
      className={className}
    >
      <input
        id={inputId}
        className={controlClasses}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...rest}
      />
    </FieldShell>
  )
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

export function Select({
  label,
  error,
  hint,
  required,
  className,
  id,
  children,
  ...rest
}: SelectProps) {
  const selectId = id ?? rest.name
  const errorId = error ? `${selectId}-error` : undefined
  return (
    <FieldShell
      label={label}
      htmlFor={selectId}
      error={error}
      errorId={errorId}
      hint={hint}
      required={required}
      className={className}
    >
      <select
        id={selectId}
        className={controlClasses}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  hint?: string
}

export function Textarea({
  label,
  error,
  hint,
  required,
  className,
  id,
  ...rest
}: TextareaProps) {
  const textareaId = id ?? rest.name
  const errorId = error ? `${textareaId}-error` : undefined
  return (
    <FieldShell
      label={label}
      htmlFor={textareaId}
      error={error}
      errorId={errorId}
      hint={hint}
      required={required}
      className={className}
    >
      <textarea
        id={textareaId}
        className={cn(controlClasses, 'min-h-20 resize-y')}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...rest}
      />
    </FieldShell>
  )
}
