'use client'

import { useCallback, useEffect, useState } from 'react'
import { saveSubscription, removeSubscription } from '@/app/[locale]/kitchen/push-actions'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from(rawData.split('').map(c => c.charCodeAt(0)))
}

export function usePushNotifications(restaurantId: string, role = 'kitchen') {
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const isPushSupported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window

  useEffect(() => {
    if (!isPushSupported) return
    navigator.serviceWorker.ready.then(reg => {
      reg.pushManager.getSubscription().then(sub => {
        setIsSubscribed(!!sub)
      })
    })
  }, [isPushSupported])

  const subscribe = useCallback(async () => {
    if (!isPushSupported) return
    setIsLoading(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return

      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        ).buffer as ArrayBuffer,
      })

      const rawKey = sub.getKey('p256dh')
      const rawAuth = sub.getKey('auth')
      if (!rawKey || !rawAuth) return

      const result = await saveSubscription(restaurantId, role, {
        endpoint: sub.endpoint,
        keys: {
          p256dh: btoa(String.fromCharCode(...Array.from(new Uint8Array(rawKey)))),
          auth: btoa(String.fromCharCode(...Array.from(new Uint8Array(rawAuth)))),
        },
      })
      if (!result.error) setIsSubscribed(true)
    } finally {
      setIsLoading(false)
    }
  }, [isPushSupported, restaurantId, role])

  const unsubscribe = useCallback(async () => {
    if (!isPushSupported) return
    setIsLoading(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (!sub) return
      await removeSubscription(sub.endpoint)
      await sub.unsubscribe()
      setIsSubscribed(false)
    } finally {
      setIsLoading(false)
    }
  }, [isPushSupported])

  return { isPushSupported, isSubscribed, isLoading, subscribe, unsubscribe }
}
