'use client'

import { useState, useTransition } from 'react'
import { CupSoda, Receipt, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { useMenuLocale } from './locale-context'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import { requestService } from './actions'

type ServiceType = 'call_waiter' | 'request_bill' | 'request_water'

interface Props {
  qrToken: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ServiceSheet({ qrToken, open, onOpenChange }: Props) {
  const { t } = useMenuLocale()
  const [type, setType] = useState<ServiceType | null>(null)
  const [note, setNote] = useState('')
  const [pending, startTransition] = useTransition()

  function submit(selected: ServiceType) {
    startTransition(async () => {
      const result = await requestService({
        qr_token: qrToken,
        type: selected,
        note: note.trim() || undefined,
      })
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(t.sent)
      setType(null)
      setNote('')
      onOpenChange(false)
    })
  }

  const buttons: Array<{ key: ServiceType; label: string; icon: React.ElementType }> = [
    { key: 'call_waiter',   label: t.callWaiter,   icon: UserRound },
    { key: 'request_bill',  label: t.requestBill,  icon: Receipt },
    { key: 'request_water', label: t.requestWater, icon: CupSoda },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle className="text-start">{t.serviceTitle}</SheetTitle>
          <SheetDescription className="text-start">{t.noteOptional}</SheetDescription>
        </SheetHeader>

        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t.specialRequestPlaceholder}
          rows={2}
          className="mt-3"
        />

        <div className="mt-4 grid grid-cols-1 gap-2">
          {buttons.map(({ key, label, icon: Icon }) => (
            <Button
              key={key}
              variant={type === key ? 'primary' : 'secondary'}
              size="lg"
              className="justify-start gap-3"
              disabled={pending}
              onClick={() => { setType(key); submit(key) }}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
