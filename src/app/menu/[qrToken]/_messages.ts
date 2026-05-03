import type { LocaleCode } from '@/lib/menu-locale'

export interface MenuMessages {
  table: string
  addToCart: string
  viewCart: string
  items: string
  item: string
  yourOrder: string
  specialRequest: string
  specialRequestPlaceholder: string
  placeOrder: string
  placing: string
  emptyCart: string
  callWaiter: string
  requestBill: string
  requestWater: string
  service: string
  serviceTitle: string
  noteOptional: string
  send: string
  sent: string
  orderConfirmed: string
  orderNumber: string
  total: string
  remove: string
  unavailable: string
  description: string
  back: string
  switchLocale: string
  status: string
  orderStatus: {
    pending: string
    acknowledged: string
    preparing: string
    ready: string
    served: string
    cancelled: string
  }
}

export async function loadMenuMessages(locale: LocaleCode): Promise<MenuMessages> {
  const mod = await import(`../../../../messages/${locale}.json`)
  const m = (mod.default ?? mod) as { publicMenu?: MenuMessages }
  if (!m.publicMenu) {
    throw new Error(`publicMenu missing in messages/${locale}.json`)
  }
  return m.publicMenu
}
