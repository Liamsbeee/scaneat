// ESC/POS ticket composer. Two layouts (kitchen vs counter) plus per-event
// banners (addendum / cancel / reprint). Uses node-thermal-printer's
// imperative API which buffers a script that is sent on execute().

export type BridgeOrderEvent = {
  kind: 'order' | 'addendum' | 'cancel' | 'reprint' | 'test'
  order_id: string
  order_number: number
  created_at: string
  status: string
  table: { number: number; label: string | null } | null
  customer_note: string | null
  currency: string
  total_amount: number
  items: Array<{
    qty: number
    name_fr: string
    name_ar: string | null
    name_en: string | null
    price: number
    note: string | null
  }>
  render_hints: {
    locale: 'fr' | 'ar-MA' | 'en'
    paper_width_mm: 58 | 80
    show_logo: boolean
    bridge_role: 'kitchen' | 'counter' | 'both'
    bridge_name: string
  }
}

type Labels = {
  table: string
  total: string
  note: string
  items: string
  reprint: string
  cancel: string
  addendum: string
  test: string
  counterTitle: string
  payOnCounter: string
  count_one: string
  count_many: string
}

const LABEL_BY_LOCALE: Record<string, Labels> = {
  fr: {
    table: 'Table',
    total: 'TOTAL',
    note: 'Note client',
    items: 'articles',
    reprint: 'REIMPRESSION',
    cancel: 'ANNULE',
    addendum: 'AJOUT',
    test: 'TEST',
    counterTitle: 'CAISSE',
    payOnCounter: 'A encaisser sur la caisse',
    count_one: 'article',
    count_many: 'articles',
  },
  'ar-MA': {
    table: 'Table', // header stays Latin
    total: 'TOTAL',
    note: 'Note',
    items: 'articles',
    reprint: 'REIMPRESSION',
    cancel: 'ANNULE',
    addendum: 'AJOUT',
    test: 'TEST',
    counterTitle: 'CAISSE',
    payOnCounter: 'A encaisser sur la caisse',
    count_one: 'article',
    count_many: 'articles',
  },
  en: {
    table: 'Table',
    total: 'TOTAL',
    note: 'Customer note',
    items: 'items',
    reprint: 'REPRINT',
    cancel: 'CANCELLED',
    addendum: 'ADD',
    test: 'TEST',
    counterTitle: 'COUNTER',
    payOnCounter: 'Cash up at the till',
    count_one: 'item',
    count_many: 'items',
  },
}

function nameFor(item: BridgeOrderEvent['items'][number], locale: string): string {
  if (locale === 'ar-MA' && item.name_ar) return item.name_ar
  if (locale === 'en' && item.name_en) return item.name_en
  return item.name_fr || item.name_en || item.name_ar || ''
}

function timeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Printer = any

function renderHeader(printer: Printer, ev: BridgeOrderEvent, labels: Labels, role: 'kitchen' | 'counter') {
  printer.alignCenter()
  printer.bold(true)
  printer.setTextSize(1, 1)
  if (role === 'counter') {
    printer.println(labels.counterTitle)
  }
  printer.setTextSize(0, 0)
  printer.println(ev.render_hints.bridge_name)
  printer.bold(false)
  printer.drawLine()
}

function renderBanner(printer: Printer, ev: BridgeOrderEvent, labels: Labels) {
  if (ev.kind === 'order') return
  printer.alignCenter()
  printer.bold(true)
  printer.invert(true)
  printer.setTextSize(1, 1)
  const banner =
    ev.kind === 'cancel' ? labels.cancel :
    ev.kind === 'addendum' ? labels.addendum :
    ev.kind === 'reprint' ? labels.reprint :
    ev.kind === 'test' ? labels.test : ''
  printer.println(` ${banner} `)
  printer.invert(false)
  printer.setTextSize(0, 0)
  printer.bold(false)
  printer.newLine()
}

function renderOrderMeta(printer: Printer, ev: BridgeOrderEvent, labels: Labels) {
  printer.alignLeft()
  printer.bold(true)
  printer.setTextSize(2, 2)
  printer.println(`#${String(ev.order_number).padStart(3, '0')}`)
  printer.setTextSize(0, 0)
  printer.bold(false)
  printer.println(timeShort(ev.created_at))
  if (ev.table) {
    printer.println(`${labels.table}: ${ev.table.label ?? ''} ${ev.table.number}`.trim())
  }
  printer.drawLine()
}

function renderKitchenBody(printer: Printer, ev: BridgeOrderEvent, labels: Labels) {
  const locale = ev.render_hints.locale
  printer.alignLeft()
  for (const it of ev.items) {
    printer.bold(true)
    printer.println(`${it.qty}x ${nameFor(it, locale)}`)
    printer.bold(false)
    if (it.note) printer.println(`   >> ${it.note}`)
  }
  if (ev.customer_note) {
    printer.drawLine()
    printer.bold(true)
    printer.println(labels.note + ':')
    printer.bold(false)
    printer.println(ev.customer_note)
  }
}

function renderCounterBody(printer: Printer, ev: BridgeOrderEvent, labels: Labels) {
  printer.alignLeft()
  const count = ev.items.reduce((sum, it) => sum + it.qty, 0)
  printer.println(`${count} ${count === 1 ? labels.count_one : labels.count_many}`)
  printer.drawLine()
  printer.bold(true)
  printer.setTextSize(1, 1)
  printer.println(`${labels.total}  ${ev.total_amount.toFixed(2)} ${ev.currency}`)
  printer.setTextSize(0, 0)
  printer.bold(false)
  printer.drawLine()
  printer.alignCenter()
  printer.println(labels.payOnCounter)
}

function renderFooter(printer: Printer, ev: BridgeOrderEvent) {
  printer.drawLine()
  printer.alignCenter()
  printer.println(`-- ScanEat --`)
  printer.println(ev.render_hints.bridge_name)
  printer.newLine()
}

export function renderTicket(
  printer: Printer,
  ev: BridgeOrderEvent,
  settings: { paper_width_mm: 58 | 80 },
) {
  const labels = LABEL_BY_LOCALE[ev.render_hints.locale] ?? LABEL_BY_LOCALE.fr
  const role = ev.render_hints.bridge_role

  function renderOne(forRole: 'kitchen' | 'counter') {
    renderHeader(printer, ev, labels, forRole)
    renderBanner(printer, ev, labels)
    renderOrderMeta(printer, ev, labels)
    if (forRole === 'kitchen') renderKitchenBody(printer, ev, labels)
    else renderCounterBody(printer, ev, labels)
    renderFooter(printer, ev)
  }

  if (role === 'both') {
    renderOne('kitchen')
    printer.newLine()
    printer.newLine()
    renderOne('counter')
  } else {
    renderOne(role)
  }
}
