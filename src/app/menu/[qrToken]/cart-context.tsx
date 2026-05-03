'use client'

import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'

export interface CartLine {
  menu_item_id: string
  name: Record<string, string>
  price: number
  quantity: number
  note?: string
  image_url: string | null
}

interface State { lines: CartLine[]; note: string; hydrated: boolean }
type Action =
  | { type: 'ADD'; line: Omit<CartLine, 'quantity'>; quantity?: number }
  | { type: 'INC'; menu_item_id: string }
  | { type: 'DEC'; menu_item_id: string }
  | { type: 'REMOVE'; menu_item_id: string }
  | { type: 'SET_NOTE'; note: string }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; lines: CartLine[]; note: string }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ADD': {
      const existing = state.lines.find((l) => l.menu_item_id === action.line.menu_item_id)
      const qty = action.quantity ?? 1
      if (existing) {
        return {
          ...state,
          lines: state.lines.map((l) =>
            l.menu_item_id === action.line.menu_item_id
              ? { ...l, quantity: l.quantity + qty }
              : l,
          ),
        }
      }
      return { ...state, lines: [...state.lines, { ...action.line, quantity: qty }] }
    }
    case 'INC':
      return {
        ...state,
        lines: state.lines.map((l) =>
          l.menu_item_id === action.menu_item_id ? { ...l, quantity: l.quantity + 1 } : l,
        ),
      }
    case 'DEC':
      return {
        ...state,
        lines: state.lines
          .map((l) =>
            l.menu_item_id === action.menu_item_id ? { ...l, quantity: l.quantity - 1 } : l,
          )
          .filter((l) => l.quantity > 0),
      }
    case 'REMOVE':
      return { ...state, lines: state.lines.filter((l) => l.menu_item_id !== action.menu_item_id) }
    case 'SET_NOTE':
      return { ...state, note: action.note }
    case 'CLEAR':
      return { ...state, lines: [], note: '' }
    case 'HYDRATE':
      return { ...state, lines: action.lines, note: action.note, hydrated: true }
  }
}

const CartContext = createContext<{
  state: State
  dispatch: React.Dispatch<Action>
  itemCount: number
  total: number
} | null>(null)

const KEY_PREFIX = 'scaneat:cart:'

export function CartProvider({ qrToken, children }: { qrToken: string; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { lines: [], note: '', hydrated: false })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY_PREFIX + qrToken)
      if (raw) {
        const parsed = JSON.parse(raw) as { lines?: CartLine[]; note?: string }
        dispatch({ type: 'HYDRATE', lines: parsed.lines ?? [], note: parsed.note ?? '' })
      } else {
        dispatch({ type: 'HYDRATE', lines: [], note: '' })
      }
    } catch {
      dispatch({ type: 'HYDRATE', lines: [], note: '' })
    }
  }, [qrToken])

  useEffect(() => {
    if (!state.hydrated) return
    try {
      localStorage.setItem(
        KEY_PREFIX + qrToken,
        JSON.stringify({ lines: state.lines, note: state.note }),
      )
    } catch { /* ignore quota */ }
  }, [qrToken, state.hydrated, state.lines, state.note])

  const itemCount = state.lines.reduce((sum, l) => sum + l.quantity, 0)
  const total = state.lines.reduce((sum, l) => sum + l.price * l.quantity, 0)

  return (
    <CartContext.Provider value={{ state, dispatch, itemCount, total }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
