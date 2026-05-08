'use server'

import { sendPushNotification } from '@/app/[locale]/kitchen/push-actions'

export async function sendWaiterPush(
  restaurantId: string,
  payload: { title: string; body: string; url: string },
): Promise<void> {
  return sendPushNotification(restaurantId, payload, 'waiter')
}
