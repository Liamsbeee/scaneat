'use client'

import { useEffect } from 'react'

export function useTabFlash(message: string, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const original = document.title
    let toggled = false
    const interval = setInterval(() => {
      document.title = toggled ? original : message
      toggled = !toggled
    }, 1000)
    const stopOnFocus = () => {
      clearInterval(interval)
      document.title = original
    }
    window.addEventListener('focus', stopOnFocus, { once: true })
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', stopOnFocus)
      document.title = original
    }
  }, [active, message])
}
