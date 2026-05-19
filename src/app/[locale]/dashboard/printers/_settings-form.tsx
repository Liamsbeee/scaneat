'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Json } from '@/types/database'
import { toast } from 'sonner'
import { updateBridgeSettings } from './actions'

export type BridgeRow = {
  id: string
  name: string
  role: string
  status: string
  machine_name: string | null
  app_version: string | null
  last_seen_at: string | null
  last_printed_at: string | null
  last_printed_order_id: string | null
  prints_total: number
  prints_30d: number
  settings_json: Json
  token_prefix: string
  created_at: string
}

type Settings = {
  paper_width_mm: 58 | 80
  locale: 'fr' | 'ar-MA' | 'en'
  show_logo: boolean
  show_table: boolean
  beep: boolean
  cut: boolean
  cash_drawer: boolean
  font_size: 'normal' | 'large'
}

function parseSettings(raw: Json): Settings {
  const s = (raw as Record<string, unknown>) ?? {}
  return {
    paper_width_mm: (s.paper_width_mm === 58 ? 58 : 80) as 58 | 80,
    locale: (s.locale === 'ar-MA' || s.locale === 'en' ? s.locale : 'fr') as 'fr' | 'ar-MA' | 'en',
    show_logo: s.show_logo !== false,
    show_table: s.show_table !== false,
    beep: s.beep !== false,
    cut: s.cut !== false,
    cash_drawer: !!s.cash_drawer,
    font_size: s.font_size === 'large' ? 'large' : 'normal',
  }
}

export function SettingsForm({ bridge, onSaved }: { bridge: BridgeRow; onSaved: () => void }) {
  const initial = parseSettings(bridge.settings_json)
  const [name, setName] = useState(bridge.name)
  const [role, setRole] = useState<'kitchen' | 'counter' | 'both'>(bridge.role as 'kitchen' | 'counter' | 'both')
  const [s, setS] = useState<Settings>(initial)
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const r = await updateBridgeSettings({ bridge_id: bridge.id, name, role, ...s })
      if ('error' in r) toast.error(r.error ?? 'Erreur')
      else { toast.success('Réglages enregistrés'); onSaved() }
    })
  }

  return (
    <div className="mt-4 space-y-5">
      <Field label="Nom">
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </Field>

      <Field label="Rôle">
        <div className="flex gap-2">
          {(['kitchen', 'counter', 'both'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 rounded-md border px-3 py-2 text-sm ${
                role === r ? 'border-accent bg-accent-subtle text-accent' : 'border-border text-fg-muted hover:text-fg'
              }`}
            >
              {r === 'kitchen' ? 'Cuisine' : r === 'counter' ? 'Caisse' : 'Mixte'}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Largeur papier">
        <div className="flex gap-2">
          {[58, 80].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setS({ ...s, paper_width_mm: w as 58 | 80 })}
              className={`flex-1 rounded-md border px-3 py-2 text-sm ${
                s.paper_width_mm === w ? 'border-accent bg-accent-subtle text-accent' : 'border-border text-fg-muted hover:text-fg'
              }`}
            >
              {w} mm
            </button>
          ))}
        </div>
      </Field>

      <Field label="Langue du ticket">
        <div className="flex gap-2">
          {([['fr', 'Français'], ['ar-MA', 'العربية'], ['en', 'English']] as const).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setS({ ...s, locale: code })}
              className={`flex-1 rounded-md border px-3 py-2 text-sm ${
                s.locale === code ? 'border-accent bg-accent-subtle text-accent' : 'border-border text-fg-muted hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Field>

      <Toggle label="Afficher le logo" checked={s.show_logo} onChange={(v) => setS({ ...s, show_logo: v })} />
      <Toggle label="Afficher le numéro de table" checked={s.show_table} onChange={(v) => setS({ ...s, show_table: v })} />
      <Toggle label="Bip à l'impression" checked={s.beep} onChange={(v) => setS({ ...s, beep: v })} />
      <Toggle label="Couper après impression" checked={s.cut} onChange={(v) => setS({ ...s, cut: v })} />
      <Toggle label="Ouvrir le tiroir-caisse" checked={s.cash_drawer} onChange={(v) => setS({ ...s, cash_drawer: v })} />

      <div className="rounded-lg border border-border bg-bg p-3 text-xs text-fg-muted">
        <p><span className="font-medium text-fg">Token (préfixe):</span> {bridge.token_prefix}…</p>
        {bridge.machine_name && <p>Machine: {bridge.machine_name}</p>}
        {bridge.app_version && <p>Version app: {bridge.app_version}</p>}
      </div>

      <div className="flex gap-2 pt-2">
        <Button onClick={save} disabled={pending} className="flex-1">
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-wider text-fg-muted">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2.5">
      <span className="text-sm text-fg">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
