'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type LogEntry = { ts?: string; level?: 'info' | 'warn' | 'error'; msg: string }

export function LiveLogs({ bridgeId }: { bridgeId: string }) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false

    const load = async () => {
      const { data } = await supabase
        .from('print_bridges')
        .select('recent_logs_json')
        .eq('id', bridgeId)
        .maybeSingle()
      if (cancelled) return
      const arr = Array.isArray(data?.recent_logs_json) ? (data!.recent_logs_json as LogEntry[]) : []
      setLogs(arr)
      setLoading(false)
    }
    load()

    const channel = supabase
      .channel(`bridge-logs:${bridgeId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'print_bridges', filter: `id=eq.${bridgeId}` },
        (payload) => {
          const newRow = payload.new as { recent_logs_json: LogEntry[] }
          if (Array.isArray(newRow.recent_logs_json)) setLogs(newRow.recent_logs_json)
        })
      .subscribe()

    const poll = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(poll)
      supabase.removeChannel(channel)
    }
  }, [bridgeId])

  if (loading) return <p className="mt-4 text-sm text-fg-muted">Chargement…</p>
  if (logs.length === 0) {
    return (
      <div className="mt-4 rounded-md border border-dashed border-border bg-bg/40 p-6 text-center text-sm text-fg-muted">
        Aucun log encore. Les logs arrivent quand l&apos;imprimante est en ligne.
      </div>
    )
  }

  return (
    <div className="mt-4 max-h-[70vh] overflow-y-auto rounded-md border border-border bg-fg/95 p-3 font-mono text-xs leading-relaxed text-bg">
      {logs.slice().reverse().map((l, i) => (
        <div key={i} className="flex gap-2">
          <span className="shrink-0 text-bg/60">{l.ts ? new Date(l.ts).toLocaleTimeString('fr-FR') : '--:--:--'}</span>
          <span className={`shrink-0 ${l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-amber-300' : 'text-bg/80'}`}>
            {(l.level ?? 'info').toUpperCase().padEnd(5, ' ')}
          </span>
          <span className="break-words text-bg">{l.msg}</span>
        </div>
      ))}
    </div>
  )
}
