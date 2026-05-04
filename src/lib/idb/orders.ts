import { getStaffDB, type OrderWithItems } from './staff-db'

export async function getActiveOrders(restaurantId: string): Promise<OrderWithItems[]> {
  try {
    const db = await getStaffDB()
    const all = await db.getAllFromIndex('orders', 'by-restaurant', restaurantId)
    return all.filter(o => o.status !== 'served' && o.status !== 'cancelled')
  } catch {
    return []
  }
}

export async function putOrders(orders: OrderWithItems[]): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('orders', 'readwrite')
    await Promise.all(orders.map(o => tx.store.put(o)))
    await tx.done
  } catch {}
}

export async function patchOrderStatus(orderId: string, newStatus: string): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('orders', 'readwrite')
    const order = await tx.store.get(orderId)
    if (order) await tx.store.put({ ...order, status: newStatus })
    await tx.done
  } catch {}
}

export async function removeOrder(orderId: string): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('orders', orderId)
  } catch {}
}
