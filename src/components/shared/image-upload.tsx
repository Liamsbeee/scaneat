'use client'

import { useState } from 'react'
import { Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { uploadMenuImage, deleteMenuImage } from '@/lib/supabase/storage'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface Props {
  restaurantId: string
  value: string | null
  path: string | null
  onChange: (url: string | null, path: string | null) => void
  className?: string
}

export function ImageUpload({ restaurantId, value, path, onChange, className }: Props) {
  const [uploading, setUploading] = useState(false)

  async function handleFile(file: File) {
    setUploading(true)
    const result = await uploadMenuImage(restaurantId, file)
    setUploading(false)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    onChange(result.url, result.path)
  }

  async function handleDelete() {
    if (path) await deleteMenuImage(path)
    onChange(null, null)
  }

  if (uploading) {
    return <Skeleton className={cn('h-32 w-32 rounded-md', className)} />
  }

  if (value) {
    return (
      <div className={cn('group relative h-32 w-32 overflow-hidden rounded-md border border-border', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="" className="h-full w-full object-cover" />
        <button
          type="button"
          onClick={handleDelete}
          className="absolute end-1 top-1 rounded-full bg-fg/70 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          aria-label="Remove image"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    )
  }

  return (
    <label className={cn(
      'flex h-32 w-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-bg/50 text-fg-muted transition-colors hover:border-border-strong hover:text-fg',
      className,
    )}>
      <Upload className="h-5 w-5" strokeWidth={1.5} />
      <span className="text-xs">Upload</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
    </label>
  )
}
