'use client'

import { useState } from 'react'
import { Bell } from 'lucide-react'
import { useMenuLocale } from './locale-context'
import { ServiceSheet } from './_service-sheet'

interface Props { qrToken: string }

export function ServiceFab({ qrToken }: Props) {
  const [open, setOpen] = useState(false)
  const { t } = useMenuLocale()

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.service}
        className="fixed bottom-20 end-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-teal text-teal-fg shadow-lg transition-colors hover:bg-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2"
      >
        <Bell className="h-5 w-5" />
      </button>
      <ServiceSheet open={open} onOpenChange={setOpen} qrToken={qrToken} />
    </>
  )
}
