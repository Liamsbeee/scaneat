'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { playChime } from '@/lib/sounds/alert'

// Safari (iOS/iPadOS) exposes AudioContext only behind the webkit prefix until 16.4.
type AudioContextCtor = typeof AudioContext
function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    AudioContext?: AudioContextCtor
    webkitAudioContext?: AudioContextCtor
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

// iOS Safari needs an actual silent buffer played inside a user-gesture
// handler to fully unlock the audio output. .resume() alone is not enough.
function primeAudio(ctx: AudioContext) {
  try {
    const buffer = ctx.createBuffer(1, 1, 22050)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    if (typeof source.start === 'function') source.start(0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    else (source as any).noteOn?.(0)
  } catch {}
}

export function useSoundAlert() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('staff_sound') !== 'false'
  })
  const ctxRef = useRef<AudioContext | null>(null)
  const unlockedRef = useRef(false)

  // On the very first user gesture anywhere on the page, create the
  // AudioContext, resume it, and play a 1-sample silent buffer. That
  // sequence is what iOS Safari requires to allow future programmatic
  // sounds to actually be audible.
  useEffect(() => {
    const unlock = () => {
      if (unlockedRef.current) return
      const Ctor = getAudioContextCtor()
      if (!Ctor) return
      try {
        if (!ctxRef.current) ctxRef.current = new Ctor()
        if (ctxRef.current.state === 'suspended') {
          ctxRef.current.resume().catch(() => {})
        }
        primeAudio(ctxRef.current)
        unlockedRef.current = true
      } catch {}
    }
    window.addEventListener('touchend', unlock, { passive: true, once: false })
    window.addEventListener('pointerup', unlock, { once: false })
    window.addEventListener('click', unlock, { once: false })
    window.addEventListener('keydown', unlock, { once: false })
    return () => {
      window.removeEventListener('touchend', unlock)
      window.removeEventListener('pointerup', unlock)
      window.removeEventListener('click', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const playAlert = useCallback(() => {
    if (!enabled) return
    const Ctor = getAudioContextCtor()
    if (!Ctor) return
    try {
      if (!ctxRef.current) ctxRef.current = new Ctor()
      if (ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {})
      }
      playChime(ctxRef.current)
    } catch {}
  }, [enabled])

  const toggleSound = useCallback(() => {
    setEnabled(prev => {
      const next = !prev
      localStorage.setItem('staff_sound', String(next))
      // Toggling sound counts as a user gesture — fully unlock audio so the
      // very next alert plays on iOS Safari.
      if (next) {
        const Ctor = getAudioContextCtor()
        if (Ctor) {
          try {
            if (!ctxRef.current) ctxRef.current = new Ctor()
            if (ctxRef.current.state === 'suspended') ctxRef.current.resume().catch(() => {})
            primeAudio(ctxRef.current)
            unlockedRef.current = true
          } catch {}
        }
      }
      return next
    })
  }, [])

  return { soundEnabled: enabled, playAlert, toggleSound }
}
