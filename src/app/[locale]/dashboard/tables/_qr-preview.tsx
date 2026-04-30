'use client'

import { useEffect, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { menuUrlForToken } from '@/lib/qr'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  tableNumber: number
  label: string | null
  qrToken: string
}

export function QrPreview({ open, onOpenChange, tableNumber, label, qrToken }: Props) {
  const url = menuUrlForToken(qrToken)
  const [svg, setSvg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!open) return
    setSvg(null)
    import('qrcode').then((mod) => {
      mod.default
        .toString(url, { type: 'svg', margin: 1, width: 320, errorCorrectionLevel: 'M', color: { dark: '#171717', light: '#FFFFFF' } })
        .then((s) => { if (!cancelled) setSvg(s) })
    })
    return () => { cancelled = true }
  }, [open, url])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Link copied')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Couldn't copy")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Table {tableNumber}{label ? ` · ${label}` : ''}</DialogTitle>
          <DialogDescription>Print this QR code and place it on the table.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="rounded-md border border-border p-3" dangerouslySetInnerHTML={svg ? { __html: svg } : { __html: '' }} />
          <div className="flex w-full items-center gap-2">
            <code className="flex-1 truncate rounded-xs border border-border bg-bg px-3 py-2 text-xs text-fg-muted">{url}</code>
            <Button variant="secondary" size="sm" onClick={copy} aria-label="Copy URL">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
