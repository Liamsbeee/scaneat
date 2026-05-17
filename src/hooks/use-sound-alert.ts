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

export function useSoundAlert() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('staff_sound') !== 'false'
  })
  const ctxRef = useRef<AudioContext | null>(null)

  // Browsers require a user gesture before AudioContext produces sound.
  // On iOS Safari the context starts in 'suspended' state and only the first
  // touch will unlock it, so we also lazily create it on the first gesture.
  useEffect(() => {
    const unlock = () => {
      const Ctor = getAudioContextCtor()
      if (!Ctor) return
      if (!ctxRef.current) {
        try { ctxRef.current = new Ctor() } catch { return }
      }
      if (ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {})
      }
    }
    window.addEventListener('touchstart', unlock, { passive: true })
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('touchstart', unlock)
      window.removeEventListener('pointerdown', unlock)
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
      // Toggling sound counts as a user gesture — use it to unlock audio so
      // the very next alert actually plays on iOS Safari.
      if (next) {
        const Ctor = getAudioContextCtor()
        if (Ctor) {
          try {
            if (!ctxRef.current) ctxRef.current = new Ctor()
            if (ctxRef.current.state === 'suspended') ctxRef.current.resume().catch(() => {})
          } catch {}
        }
      }
      return next
    })
  }, [])

  return { soundEnabled: enabled, playAlert, toggleSound }
}
