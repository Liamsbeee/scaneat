type Locale = 'fr' | 'en' | 'ar-MA'

function pad(n: number) {
  return String(n).padStart(3, '0')
}

export function newOrderPush(locale: string, orderNumber: number, itemCount: number) {
  const L = (['fr', 'en', 'ar-MA'].includes(locale) ? locale : 'fr') as Locale
  switch (L) {
    case 'fr':
      return {
        title: `Commande #${pad(orderNumber)}`,
        body: `${itemCount} article${itemCount !== 1 ? 's' : ''}`,
        url: `/${L}/kitchen`,
      }
    case 'en':
      return {
        title: `Order #${pad(orderNumber)}`,
        body: `${itemCount} item${itemCount !== 1 ? 's' : ''}`,
        url: `/${L}/kitchen`,
      }
    case 'ar-MA':
      return {
        title: `طلب #${pad(orderNumber)}`,
        body: `${itemCount} عنصر`,
        url: `/${L}/kitchen`,
      }
  }
}

export function serviceRequestPush(
  locale: string,
  type: string,
  table: { label: string | null; table_number: number } | null,
  note: string | null,
) {
  const L = (['fr', 'en', 'ar-MA'].includes(locale) ? locale : 'fr') as Locale
  const labels: Record<Locale, Record<string, string>> = {
    fr:      { call_waiter: 'Appel serveur', request_bill: 'Addition', request_water: 'Eau' },
    en:      { call_waiter: 'Call waiter',   request_bill: 'Bill',     request_water: 'Water' },
    'ar-MA': { call_waiter: 'استدعاء نادل',  request_bill: 'الفاتورة', request_water: 'ماء' },
  }
  const typeLabel = labels[L][type] ?? type
  const tableStr = table ? ` — ${table.label ?? ''} ${table.table_number}`.trimEnd() : ''
  return {
    title: `${typeLabel}${tableStr}`,
    body: note ?? '',
    url: `/${L}/waiter`,
  }
}

export function orderReadyPush(locale: string, orderNumber: number) {
  const L = (['fr', 'en', 'ar-MA'].includes(locale) ? locale : 'fr') as Locale
  switch (L) {
    case 'fr':    return { title: `Commande #${pad(orderNumber)} prête`, body: '', url: `/${L}/waiter` }
    case 'en':    return { title: `Order #${pad(orderNumber)} ready`,    body: '', url: `/${L}/waiter` }
    case 'ar-MA': return { title: `طلب #${pad(orderNumber)} جاهز`,       body: '', url: `/${L}/waiter` }
  }
}
