import { cn } from '@/lib/utils'

interface FormFieldProps {
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
  className?: string
}

export function FormField({ label, error, hint, children, className }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label className="flex flex-col gap-1.5">
        <span className="block text-sm font-medium text-fg leading-none">{label}</span>
        {children}
      </label>
      {hint && !error && <p className="text-xs text-fg-muted">{hint}</p>}
      {error && (
        <p role="alert" className="flex items-center gap-1 text-xs text-danger">
          <span aria-hidden>•</span>
          {error}
        </p>
      )}
    </div>
  )
}
