'use client'

import { useState, useTransition } from 'react'
import { Printer, Activity, Settings as SettingsIcon, Trash2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { toast } from 'sonner'
import { SettingsForm, type BridgeRow } from './_settings-form'
import { LiveLogs } from './_live-logs'
import { revokeBridge, deleteBridge, testPrint } from './actions'

function relativeTime(iso: string | null): string {
  if (!iso) return 'jamais'
  const ms = Date.now() - new Date(iso).getTime()
  if (ms < 60_000) return 'à l\'instant'
  if (ms < 3_600_000) return `il y a ${Math.floor(ms / 60_000)} min`
  if (ms < 86_400_000) return `il y a ${Math.floor(ms / 3_600_000)} h`
  return `il y a ${Math.floor(ms / 86_400_000)} j`
}

function isOnline(b: BridgeRow): boolean {
  if (b.status !== 'online') return false
  if (!b.last_seen_at) return false
  return Date.now() - new Date(b.last_seen_at).getTime() < 5 * 60_000
}

const ROLE_LABEL: Record<string, string> = {
  kitchen: 'Cuisine',
  counter: 'Caisse',
  both: 'Mixte',
}

export function PrintersList({ bridges }: { bridges: BridgeRow[]; restaurantId: string }) {
  const [settingsBridge, setSettingsBridge] = useState<BridgeRow | null>(null)
  const [logsBridge, setLogsBridge] = useState<BridgeRow | null>(null)
  const [pending, startTransition] = useTransition()

  if (bridges.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
        <Printer className="mx-auto h-8 w-8 text-fg-muted" />
        <p className="mt-3 text-sm font-medium text-fg">Aucune imprimante connectée</p>
        <p className="mt-1 text-xs text-fg-muted">Ajoutez votre première imprimante pour que les commandes s&apos;impriment automatiquement.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {bridges.map((b) => {
        const online = isOnline(b)
        return (
          <div key={b.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-start gap-3">
                <span className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  online ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'
                }`}>
                  <Printer className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-fg">{b.name}</p>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
                      {ROLE_LABEL[b.role] ?? b.role}
                    </span>
                    {b.status === 'revoked' && (
                      <span className="rounded-full bg-danger-subtle px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-danger">
                        révoquée
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">
                    {online ? <span className="text-success">● En ligne</span> : <span className="text-warning">● Hors ligne</span>}
                    {b.machine_name && <> · {b.machine_name}</>}
                    {b.app_version && <> · v{b.app_version}</>}
                    {' · '}vu {relativeTime(b.last_seen_at)}
                  </p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {b.prints_total ?? 0} tickets imprimés · dernier {relativeTime(b.last_printed_at)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!online || pending || b.status === 'revoked'}
                  onClick={() => {
                    startTransition(async () => {
                      const r = await testPrint(b.id)
                      if ('error' in r) toast.error(r.error ?? 'Erreur')
                      else toast.success(r.delivered > 0 ? 'Test envoyé' : 'Imprimante hors ligne')
                    })
                  }}
                >
                  <Send className="h-3.5 w-3.5" /> Test
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setLogsBridge(b)}>
                  <Activity className="h-3.5 w-3.5" /> Logs
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setSettingsBridge(b)}>
                  <SettingsIcon className="h-3.5 w-3.5" /> Réglages
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger hover:bg-danger-subtle"
                  disabled={pending}
                  onClick={() => {
                    if (!confirm('Supprimer cette imprimante définitivement ?')) return
                    startTransition(async () => {
                      const r = b.status === 'revoked' ? await deleteBridge(b.id) : await revokeBridge(b.id)
                      if ('error' in r) toast.error(r.error ?? 'Erreur')
                      else toast.success(b.status === 'revoked' ? 'Supprimée' : 'Révoquée')
                    })
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )
      })}

      <Sheet open={!!settingsBridge} onOpenChange={(o) => !o && setSettingsBridge(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Réglages de l&apos;imprimante</SheetTitle>
          </SheetHeader>
          {settingsBridge && (
            <SettingsForm
              bridge={settingsBridge}
              onSaved={() => setSettingsBridge(null)}
            />
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={!!logsBridge} onOpenChange={(o) => !o && setLogsBridge(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Logs en direct — {logsBridge?.name}</SheetTitle>
          </SheetHeader>
          {logsBridge && <LiveLogs bridgeId={logsBridge.id} />}
        </SheetContent>
      </Sheet>
    </div>
  )
}
