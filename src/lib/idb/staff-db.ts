import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
type ServiceRequest = Tables<'service_requests'>

export type OrderWithItems = Order & { order_items: OrderItem[] }

export interface PendingAction {
  key?: number
  type: 'update_order_status' | 'update_service_request_status'
  id: string
  newStatus: string
  ts: number
}

interface StaffDB extends DBSchema {
  orders: {
    key: string
    value: OrderWithItems
    indexes: { 'by-restaurant': string }
  }
  serviceRequests: {
    key: string
    value: ServiceRequest
    indexes: { 'by-restaurant': string }
  }
  pendingActions: {
    key: number
    value: PendingAction
  }
}

let _db: Promise<IDBPDatabase<StaffDB>> | null = null

export function getStaffDB(): Promise<IDBPDatabase<StaffDB>> {
  if (!_db) {
    _db = openDB<StaffDB>('scaneat-staff', 1, {
      upgrade(db) {
        const orders = db.createObjectStore('orders', { keyPath: 'id' })
        orders.createIndex('by-restaurant', 'restaurant_id')
        const reqs = db.createObjectStore('serviceRequests', { keyPath: 'id' })
        reqs.createIndex('by-restaurant', 'restaurant_id')
        db.createObjectStore('pendingActions', { keyPath: 'key', autoIncrement: true })
      },
    })
  }
  return _db
}
