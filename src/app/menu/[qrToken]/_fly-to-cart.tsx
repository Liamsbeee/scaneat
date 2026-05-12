'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'

interface Flight {
  id: string
  imageUrl: string
  fromX: number
  fromY: number
  fromSize: number
  toX: number
  toY: number
}

interface CtxShape {
  launch: (rect: DOMRect, imageUrl: string | null) => void
}

const FlyToCartCtx = createContext<CtxShape | null>(null)

const FLIGHT_MS = 620

/** Compute the cart bar's center, falling back to "bottom of viewport" when
 *  the bar isn't rendered yet (itemCount was 0 before this tap). */
function computeCartTarget(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 0, y: 0 }
  const bar = document.querySelector<HTMLElement>('[data-cart-bar]')
  if (bar) {
    const r = bar.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight - 36 }
}

export function FlyToCartProvider({ children }: { children: ReactNode }) {
  const [flights, setFlights] = useState<Flight[]>([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  const launch = useCallback((rect: DOMRect, imageUrl: string | null) => {
    if (!imageUrl) return
    const target = computeCartTarget()
    const size = Math.min(Math.max(Math.min(rect.width, rect.height), 56), 96)
    const id = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
    setFlights((prev) => [
      ...prev,
      {
        id,
        imageUrl,
        fromX: rect.left + rect.width / 2,
        fromY: rect.top + rect.height / 2,
        fromSize: size,
        toX: target.x,
        toY: target.y,
      },
    ])
    setTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.id !== id))
    }, FLIGHT_MS + 60)
  }, [])

  return (
    <FlyToCartCtx.Provider value={{ launch }}>
      {children}
      {mounted &&
        createPortal(
          <div className="pointer-events-none fixed inset-0 z-[60]">
            <AnimatePresence>
              {flights.map((f) => {
                const dx = f.toX - f.fromX
                const dy = f.toY - f.fromY
                return (
                  <motion.img
                    key={f.id}
                    src={f.imageUrl}
                    alt=""
                    aria-hidden
                    initial={{
                      x: f.fromX - f.fromSize / 2,
                      y: f.fromY - f.fromSize / 2,
                      width: f.fromSize,
                      height: f.fromSize,
                      opacity: 0.95,
                      rotate: 0,
                    }}
                    animate={{
                      x: [f.fromX - f.fromSize / 2, f.fromX - f.fromSize / 2 + dx * 0.4, f.fromX - f.fromSize / 2 + dx],
                      y: [f.fromY - f.fromSize / 2, f.fromY - f.fromSize / 2 + dy * 0.3 - 60, f.fromY - f.fromSize / 2 + dy],
                      width: [f.fromSize, f.fromSize * 0.7, 28],
                      height: [f.fromSize, f.fromSize * 0.7, 28],
                      opacity: [0.95, 0.95, 0.2],
                      rotate: [0, 12, -20],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: FLIGHT_MS / 1000,
                      ease: [0.65, 0, 0.35, 1],
                      times: [0, 0.55, 1],
                    }}
                    className="absolute rounded-full object-cover shadow-lg ring-2 ring-white/80"
                  />
                )
              })}
            </AnimatePresence>
          </div>,
          document.body,
        )}
    </FlyToCartCtx.Provider>
  )
}

export function useFlyToCart() {
  return useContext(FlyToCartCtx)
}
