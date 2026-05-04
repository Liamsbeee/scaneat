'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { playChime } from '@/lib/sounds/alert'

export function useSoundAlert() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('staff_sound') !== 'false'
  })
  const ctxRef = useRef<AudioContext | null>(null)

  // Browsers require a user gesture before AudioContext produces sound.
  // Resume on any interaction so the first alert isn't silently dropped.
  useEffect(() => {
    const resume = () => {
      if (ctxRef.current?.state === 'suspended') ctxRef.current.resume()
    }
    window.addEventListener('pointerdown', resume)
    window.addEventListener('keydown', resume)
    return () => {
      window.removeEventListener('pointerdown', resume)
      window.removeEventListener('keydown', resume)
    }
  }, [])

  const playAlert = useCallback(() => {
    if (!enabled) return
    try {
      if (!ctxRef.current) ctxRef.current = new AudioContext()
      playChime(ctxRef.current)
    } catch {}
  }, [enabled])

  const toggleSound = useCallback(() => {
    setEnabled(prev => {
      const next = !prev
      localStorage.setItem('staff_sound', String(next))
      return next
    })
  }, [])

  return { soundEnabled: enabled, playAlert, toggleSound }
}
