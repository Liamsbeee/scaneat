'use client'

import { useState, useTransition } from 'react'
import { Power, Clock, Send } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import type { Json } from '@/types/database'
import { updateOperations } from './actions'

type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Lun' },
  { key: 'tue', label: 'Mar' },
  { key: 'wed', label: 'Mer' },
  { key: 'thu', label: 'Jeu' },
  { key: 'fri', label: 'Ven' },
  { key: 'sat', label: 'Sam' },
  { key: 'sun', label: 'Dim' },
]

type Hours = Record<DayKey, [string, string] | null>

function emptyHours(): Hours {
  return DAYS.reduce((acc, d) => { acc[d.key] = ['11:00', '23:30']; return acc }, {} as Hours)
}

function parseHours(raw: Json | null): Hours {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyHours()
  const out: Hours = {} as Hours
  for (const d of DAYS) {
    const v = (raw as Record<string, unknown>)[d.key]
    if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string') {
      out[d.key] = [v[0], v[1]]
    } else {
      out[d.key] = null
    }
  }
  return out
}

export function OperationsCard({ restaurant }: {
  restaurant: {
    id: string
    is_paused: boolean
    auto_send_to_kitchen: boolean
    service_hours_json: Json | null
    timezone: string
  }
}) {
  const [paused, setPaused] = useState(restaurant.is_paused)
  const [autoSend, setAutoSend] = useState(restaurant.auto_send_to_kitchen)
  const [enableHours, setEnableHours] = useState(restaurant.service_hours_json !== null)
  const [hours, setHours] = useState<Hours>(parseHours(restaurant.service_hours_json))
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const r = await updateOperations({
        restaurant_id: restaurant.id,
        is_paused: paused,
        auto_send_to_kitchen: autoSend,
        service_hours: enableHours ? hours : null,
      })
      if ('error' in r) toast.error(r.error ?? 'Erreur')
      else toast.success('Enregistré')
    })
  }

  return (
    <Card>
      <CardContent className="space-y-6 p-6">
        <div>
          <h2 className="text-base font-semibold text-fg">Opérations</h2>
          <p className="mt-0.5 text-sm text-fg-muted">Contrôlez quand les clients peuvent commander.</p>
        </div>

        {/* Pause */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-bg p-4">
          <div className="flex items-start gap-3">
            <Power className={`mt-0.5 h-5 w-5 ${paused ? 'text-danger' : 'text-success'}`} />
            <div>
              <p className="text-sm font-medium text-fg">Pause des commandes</p>
              <p className="mt-0.5 text-xs text-fg-muted">
                Quand activé, les clients voient un écran &quot;Fermé&quot; et ne peuvent pas commander.
              </p>
            </div>
          </div>
          <Switch checked={paused} onCheckedChange={setPaused} />
        </div>

        {/* Auto send */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-bg p-4">
          <div className="flex items-start gap-3">
            <Send className={`mt-0.5 h-5 w-5 ${autoSend ? 'text-accent' : 'text-fg-muted'}`} />
            <div>
              <p className="text-sm font-medium text-fg">Envoyer automatiquement en cuisine</p>
              <p className="mt-0.5 text-xs text-fg-muted">
                Si désactivé, les commandes attendent votre validation avant d&apos;être imprimées.
                Conseillé pour les premiers jours.
              </p>
            </div>
          </div>
          <Switch checked={autoSend} onCheckedChange={setAutoSend} />
        </div>

        {/* Service hours */}
        <div className="rounded-lg border border-border bg-bg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-fg-muted" />
              <div>
                <p className="text-sm font-medium text-fg">Horaires de service</p>
                <p className="mt-0.5 text-xs text-fg-muted">
                  En dehors des heures, les clients voient un écran &quot;Fermé&quot;.
                </p>
              </div>
            </div>
            <Switch checked={enableHours} onCheckedChange={setEnableHours} />
          </div>

          {enableHours && (
            <div className="mt-4 space-y-2">
              {DAYS.map((d) => {
                const v = hours[d.key]
                return (
                  <div key={d.key} className="flex items-center gap-2">
                    <span className="w-10 text-xs font-medium uppercase tracking-wider text-fg-muted">{d.label}</span>
                    <Switch
                      checked={v !== null}
                      onCheckedChange={(on) => setHours({ ...hours, [d.key]: on ? ['11:00', '23:30'] : null })}
                    />
                    {v !== null ? (
                      <>
                        <Input
                          type="time"
                          value={v[0]}
                          onChange={(e) => setHours({ ...hours, [d.key]: [e.target.value, v[1]] })}
                          className="w-28"
                        />
                        <span className="text-fg-muted">→</span>
                        <Input
                          type="time"
                          value={v[1]}
                          onChange={(e) => setHours({ ...hours, [d.key]: [v[0], e.target.value] })}
                          className="w-28"
                        />
                      </>
                    ) : (
                      <span className="text-xs text-fg-muted">Fermé</span>
                    )}
                  </div>
                )
              })}
              <p className="mt-2 text-xs text-fg-muted">Fuseau horaire : {restaurant.timezone}</p>
            </div>
          )}
        </div>

        <Button onClick={save} disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer'}</Button>
      </CardContent>
    </Card>
  )
}
