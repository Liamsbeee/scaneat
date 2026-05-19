// Minimal SSE client. We avoid the eventsource npm package so we can ship as a
// single pkg-built .exe without native build steps; the wire format is simple.

import * as https from 'node:https'
import * as http from 'node:http'
import { URL } from 'node:url'
import { log } from './log'

export type SSEEvent = { id: string | null; event: string; data: string }

export type SSEClient = {
  close: () => void
  isOpen: () => boolean
}

export function startSSE(
  url: string,
  token: string,
  lastEventId: string | null,
  onEvent: (ev: SSEEvent) => void,
  onOpen: () => void,
  onClose: (reason: string) => void,
): SSEClient {
  let closed = false
  let backoffMs = 1_000
  let req: http.ClientRequest | null = null
  let reconnectTimer: NodeJS.Timeout | null = null

  function connect() {
    if (closed) return
    const u = new URL(url)
    const lib = u.protocol === 'https:' ? https : http
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'text/event-stream',
      'Cache-Control': 'no-cache',
    }
    if (lastEventId) headers['Last-Event-ID'] = lastEventId

    req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'GET',
        headers,
      },
      (res) => {
        if (res.statusCode === 401 || res.statusCode === 403) {
          log('error', `SSE auth failed: ${res.statusCode}`)
          onClose('unauthorized')
          closed = true
          return
        }
        if (res.statusCode !== 200) {
          log('warn', `SSE non-200: ${res.statusCode}`)
          scheduleReconnect()
          return
        }
        onOpen()
        backoffMs = 1_000

        let buffer = ''
        res.setEncoding('utf8')
        res.on('data', (chunk: string) => {
          buffer += chunk
          let idx
          while ((idx = buffer.indexOf('\n\n')) >= 0) {
            const raw = buffer.slice(0, idx)
            buffer = buffer.slice(idx + 2)
            const ev = parseFrame(raw)
            if (ev) onEvent(ev)
          }
        })
        res.on('end', () => {
          log('warn', 'SSE stream ended')
          scheduleReconnect()
        })
        res.on('error', (err) => {
          log('warn', `SSE stream error: ${err.message}`)
          scheduleReconnect()
        })
      },
    )
    req.on('error', (err) => {
      log('warn', `SSE connect error: ${err.message}`)
      scheduleReconnect()
    })
    req.end()
  }

  function scheduleReconnect() {
    if (closed) return
    if (reconnectTimer) return
    const wait = Math.min(backoffMs, 30_000)
    backoffMs = Math.min(backoffMs * 2, 30_000)
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      connect()
    }, wait)
  }

  function parseFrame(raw: string): SSEEvent | null {
    let id: string | null = null
    let event = 'message'
    const dataLines: string[] = []
    for (const line of raw.split('\n')) {
      if (!line || line.startsWith(':')) continue
      const i = line.indexOf(':')
      if (i < 0) continue
      const field = line.slice(0, i)
      let value = line.slice(i + 1)
      if (value.startsWith(' ')) value = value.slice(1)
      if (field === 'id') id = value
      else if (field === 'event') event = value
      else if (field === 'data') dataLines.push(value)
    }
    if (dataLines.length === 0) return null
    return { id, event, data: dataLines.join('\n') }
  }

  connect()

  return {
    close: () => {
      closed = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (req) { try { req.destroy() } catch { /* ignore */ } }
    },
    isOpen: () => !closed,
  }
}

export async function httpPostJson<T = unknown>(
  url: string,
  token: string | null,
  body: unknown,
): Promise<{ status: number; body: T | null }> {
  return new Promise((resolve) => {
    const u = new URL(url)
    const lib = u.protocol === 'https:' ? https : http
    const data = JSON.stringify(body)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data).toString(),
    }
    if (token) headers.Authorization = `Bearer ${token}`
    const req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'POST',
        headers,
      },
      (res) => {
        let buf = ''
        res.setEncoding('utf8')
        res.on('data', (c: string) => (buf += c))
        res.on('end', () => {
          try { resolve({ status: res.statusCode ?? 0, body: JSON.parse(buf) as T }) }
          catch { resolve({ status: res.statusCode ?? 0, body: null }) }
        })
      },
    )
    req.on('error', () => resolve({ status: 0, body: null }))
    req.write(data)
    req.end()
  })
}

export async function httpGetJson<T = unknown>(
  url: string,
  token: string | null,
): Promise<{ status: number; body: T | null }> {
  return new Promise((resolve) => {
    const u = new URL(url)
    const lib = u.protocol === 'https:' ? https : http
    const headers: Record<string, string> = {}
    if (token) headers.Authorization = `Bearer ${token}`
    const req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'GET',
        headers,
      },
      (res) => {
        let buf = ''
        res.setEncoding('utf8')
        res.on('data', (c: string) => (buf += c))
        res.on('end', () => {
          try { resolve({ status: res.statusCode ?? 0, body: JSON.parse(buf) as T }) }
          catch { resolve({ status: res.statusCode ?? 0, body: null }) }
        })
      },
    )
    req.on('error', () => resolve({ status: 0, body: null }))
    req.end()
  })
}
