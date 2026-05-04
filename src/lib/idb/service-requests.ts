import { getStaffDB } from './staff-db'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

export async function getOpenServiceRequests(restaurantId: string): Promise<ServiceRequest[]> {
  try {
    const db = await getStaffDB()
    const all = await db.getAllFromIndex('serviceRequests', 'by-restaurant', restaurantId)
    return all.filter(r => r.status !== 'resolved')
  } catch {
    return []
  }
}

export async function putServiceRequests(requests: ServiceRequest[]): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('serviceRequests', 'readwrite')
    await Promise.all(requests.map(r => tx.store.put(r)))
    await tx.done
  } catch {}
}

export async function patchRequestStatus(requestId: string, newStatus: string): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('serviceRequests', 'readwrite')
    const req = await tx.store.get(requestId)
    if (req) await tx.store.put({ ...req, status: newStatus })
    await tx.done
  } catch {}
}

export async function removeServiceRequest(requestId: string): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('serviceRequests', requestId)
  } catch {}
}
