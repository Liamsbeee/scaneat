self.addEventListener('push', event => {
  const data = event.data?.json() ?? {}
  const title = data.title ?? 'Nouvelle commande'
  const options = {
    body: data.body ?? "Une commande vient d'arriver",
    icon: '/icons/icon.svg',
    badge: '/icons/icon.svg',
    tag: data.tag ?? 'new-order',
    renotify: true,
    data: { url: data.url ?? '/fr/kitchen' },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const targetUrl = event.notification.data?.url ?? '/fr/kitchen'
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if (client.url.includes('/kitchen') && 'focus' in client) {
            return client.focus()
          }
        }
        return clients.openWindow(targetUrl)
      }),
  )
})
