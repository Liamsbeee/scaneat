'use client'

import { useEffect, useState, useTransition } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Download, ChefHat, Coins, Combine } from 'lucide-react'
import { createPairingCode } from './actions'
import { toast } from 'sonner'

type Role = 'kitchen' | 'counter' | 'both'

function useCountdown(target: Date | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!target) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [target])
  if (!target) return null
  const diff = Math.max(0, Math.floor((target.getTime() - now) / 1000))
  const m = Math.floor(diff / 60)
  const s = diff % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function AddPrinterCard({ restaurantId }: { restaurantId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-dashed border-border bg-surface/60 p-5 text-start transition-colors hover:border-accent hover:bg-accent-subtle/40"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-subtle text-accent">
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-medium text-fg">Ajouter une imprimante</p>
              <p className="text-xs text-fg-muted">Téléchargez l&apos;app Windows et associez votre imprimante en 2 minutes</p>
            </div>
          </div>
          <Download className="h-5 w-5 text-fg-muted" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <AddPrinterFlow restaurantId={restaurantId} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AddPrinterFlow({ restaurantId }: { restaurantId: string; onClose: () => void }) {
  const [step, setStep] = useState<'choose-role' | 'code' | 'install'>('choose-role')
  const [role, setRole] = useState<Role>('kitchen')
  const [name, setName] = useState('Imprimante cuisine')
  const [code, setCode] = useState<string | null>(null)
  const [expiresAt, setExpiresAt] = useState<Date | null>(null)
  const [pending, startTransition] = useTransition()
  const countdown = useCountdown(expiresAt)

  function generate() {
    startTransition(async () => {
      const res = await createPairingCode(restaurantId, role, name)
      if ('error' in res) {
        toast.error(res.error ?? 'Erreur')
        return
      }
      setCode(res.code)
      setExpiresAt(new Date(Date.now() + 10 * 60 * 1000))
      setStep('code')
    })
  }

  if (step === 'choose-role') {
    return (
      <div className="space-y-5">
        <DialogHeader>
          <DialogTitle>Quel type d&apos;imprimante ?</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <RoleOption
            selected={role === 'kitchen'}
            onClick={() => { setRole('kitchen'); setName('Imprimante cuisine') }}
            icon={<ChefHat className="h-5 w-5" />}
            title="Cuisine"
            desc="Ticket par plat, sans prix. Pour la cuisine."
          />
          <RoleOption
            selected={role === 'counter'}
            onClick={() => { setRole('counter'); setName('Imprimante caisse') }}
            icon={<Coins className="h-5 w-5" />}
            title="Caisse"
            desc="Résumé par table + total. Le caissier l'encaisse sur votre caisse."
          />
          <RoleOption
            selected={role === 'both'}
            onClick={() => { setRole('both'); setName('Imprimante mixte') }}
            icon={<Combine className="h-5 w-5" />}
            title="Les deux (mixte)"
            desc="Imprime cuisine ET caisse sur la même imprimante."
          />
        </div>
        <div>
          <label className="text-xs font-medium text-fg-muted">Nom de l&apos;imprimante</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
        </div>
        <Button onClick={generate} disabled={pending || !name.trim()} className="w-full">
          {pending ? 'Génération…' : 'Générer le code d\'association'}
        </Button>
      </div>
    )
  }

  if (step === 'code') {
    return (
      <div className="space-y-5">
        <DialogHeader>
          <DialogTitle>Code d&apos;association</DialogTitle>
        </DialogHeader>
        <div className="rounded-xl border border-accent/30 bg-accent-subtle/30 p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-accent">Entrez ce code dans ScanEat Bridge</p>
          <p className="my-3 font-mono text-5xl font-bold tracking-[0.4em] text-fg">{code}</p>
          {countdown && <p className="text-xs text-fg-muted">Expire dans {countdown}</p>}
        </div>
        <ol className="space-y-2 text-sm text-fg-muted">
          <li><span className="font-semibold text-fg">1.</span> Téléchargez ScanEat Bridge pour Windows.</li>
          <li><span className="font-semibold text-fg">2.</span> Installez et ouvrez l&apos;app (icône dans la barre des tâches).</li>
          <li><span className="font-semibold text-fg">3.</span> Cliquez sur <strong>Pair</strong> et entrez le code ci-dessus.</li>
          <li><span className="font-semibold text-fg">4.</span> Choisissez votre imprimante. Faites un test d&apos;impression.</li>
        </ol>
        <div className="flex gap-2">
          <Button asChild variant="secondary" className="flex-1">
            <a href="#download" onClick={(e) => { e.preventDefault(); setStep('install') }}>
              <Download className="h-4 w-4" /> Télécharger
            </a>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>Télécharger ScanEat Bridge</DialogTitle>
      </DialogHeader>
      <DownloadPanel />
      {code && (
        <div className="rounded-md border border-border bg-bg p-3 text-center">
          <p className="text-xs text-fg-muted">Votre code :</p>
          <p className="font-mono text-2xl font-bold tracking-widest text-fg">{code}</p>
        </div>
      )}
    </div>
  )
}

function RoleOption({
  selected, onClick, icon, title, desc,
}: { selected: boolean; onClick: () => void; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-lg border p-4 text-start transition-colors ${
        selected ? 'border-accent bg-accent-subtle/40' : 'border-border hover:bg-bg'
      }`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${selected ? 'bg-accent text-white' : 'bg-bg text-fg-muted'}`}>
        {icon}
      </span>
      <div>
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="mt-0.5 text-xs text-fg-muted">{desc}</p>
      </div>
    </button>
  )
}

function DownloadPanel() {
  const [info, setInfo] = useState<{ version: string; url: string | null } | null>(null)
  useEffect(() => {
    fetch('/api/print-bridge/latest').then((r) => r.json()).then(setInfo).catch(() => setInfo(null))
  }, [])

  if (!info) return <p className="text-sm text-fg-muted">Chargement…</p>
  if (!info.url) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        L&apos;installateur Windows arrive bientôt. Contactez-nous sur WhatsApp pour l&apos;installation manuelle.
      </div>
    )
  }
  return (
    <Button asChild className="w-full">
      <a href={info.url} download>
        <Download className="h-4 w-4" /> Télécharger v{info.version}
      </a>
    </Button>
  )
}
