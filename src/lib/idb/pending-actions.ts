import { getStaffDB, type PendingAction } from './staff-db'

export async function enqueuePendingAction(action: Omit<PendingAction, 'key'>): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.add('pendingActions', action as PendingAction)
  } catch {}
}

export async function getAllPendingActions(): Promise<PendingAction[]> {
  try {
    const db = await getStaffDB()
    return db.getAll('pendingActions')
  } catch {
    return []
  }
}

export async function clearPendingAction(key: number): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('pendingActions', key)
  } catch {}
}

export async function clearAllPendingActions(): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.clear('pendingActions')
  } catch {}
}
