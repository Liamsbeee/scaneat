'use server'

import { createClient } from '@/lib/supabase/server'
import { MOROCCO_TEMPLATE } from '@/lib/menu-templates/morocco'

export async function bulkInsertFromTemplate(
  slugs: string[],
): Promise<{ error?: string; success?: true }> {
  if (slugs.length === 0) return { success: true }
  if (slugs.length > 200) return { error: 'Too many items' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)

  const restaurantId = restaurants?.[0]?.id
  if (!restaurantId) return { error: 'No restaurant found' }

  // Resolve slugs → picks. Walk template in declared order so display_order is stable.
  const picks: {
    categoryKey: string
    categoryName: { fr: string; 'ar-MA': string }
    item: typeof MOROCCO_TEMPLATE[number]['items'][number] & { video_url: string | null }
  }[] = []
  const slugSet = new Set(slugs)
  for (const cat of MOROCCO_TEMPLATE) {
    for (const item of cat.items) {
      if (slugSet.has(item.slug)) {
        picks.push({
          categoryKey: cat.key,
          categoryName: cat.name,
          item: item as typeof item & { video_url: string | null },
        })
      }
    }
  }
  if (picks.length === 0) return { error: 'No matching items' }

  // Load ALL existing categories for this restaurant. Match by FR name when
  // possible so re-imports merge into existing rows instead of duplicating
  // "Salades" / "Tajines" / etc.
  const { data: existingCategories } = await supabase
    .from('menu_categories')
    .select('id, name, display_order')
    .eq('restaurant_id', restaurantId)
    .order('display_order', { ascending: true })

  const existingByFrName = new Map<string, { id: string; display_order: number }>()
  for (const ec of existingCategories ?? []) {
    const frName = ((ec.name ?? {}) as Record<string, string>).fr?.trim().toLowerCase()
    if (frName) existingByFrName.set(frName, { id: ec.id, display_order: ec.display_order })
  }
  const maxExistingOrder = (existingCategories ?? []).reduce(
    (m, c) => (c.display_order > m ? c.display_order : m),
    -1,
  )

  // Walk distinct template categories from the picks (preserves template order).
  const distinctCategories: { key: string; name: { fr: string; 'ar-MA': string } }[] = []
  for (const cat of MOROCCO_TEMPLATE) {
    if (picks.some((p) => p.categoryKey === cat.key)) {
      distinctCategories.push({ key: cat.key, name: cat.name })
    }
  }

  // Resolve each distinct template category to a real category_id — reuse an
  // existing row when its FR name matches, otherwise insert a new row.
  const keyToCategoryId = new Map<string, string>()
  const categoriesToInsert: { name: Record<string, string>; key: string; display_order: number }[] = []
  let nextOrder = maxExistingOrder + 1
  for (const c of distinctCategories) {
    const match = existingByFrName.get(c.name.fr.trim().toLowerCase())
    if (match) {
      keyToCategoryId.set(c.key, match.id)
    } else {
      categoriesToInsert.push({
        name: c.name as Record<string, string>,
        key: c.key,
        display_order: nextOrder++,
      })
    }
  }

  if (categoriesToInsert.length > 0) {
    const { data: inserted, error: catErr } = await supabase
      .from('menu_categories')
      .insert(
        categoriesToInsert.map((c) => ({
          restaurant_id: restaurantId,
          name: c.name,
          display_order: c.display_order,
          is_active: true,
        })),
      )
      .select('id, display_order')
    if (catErr || !inserted) return { error: catErr?.message ?? 'Failed to create categories' }
    categoriesToInsert.forEach((c) => {
      const row = inserted.find((r) => r.display_order === c.display_order)
      if (row) keyToCategoryId.set(c.key, row.id)
    })
  }

  // For each resolved category, load already-present item names so we don't
  // duplicate items that were imported in a previous picker run.
  const allCategoryIds = Array.from(new Set(keyToCategoryId.values()))
  const { data: existingItems } = await supabase
    .from('menu_items')
    .select('category_id, name, display_order')
    .in('category_id', allCategoryIds)

  const existingItemNamesByCat = new Map<string, Set<string>>()
  const maxItemOrderByCat = new Map<string, number>()
  for (const ei of existingItems ?? []) {
    if (!ei.category_id) continue
    const fr = ((ei.name ?? {}) as Record<string, string>).fr?.trim().toLowerCase()
    if (fr) {
      const set = existingItemNamesByCat.get(ei.category_id) ?? new Set<string>()
      set.add(fr)
      existingItemNamesByCat.set(ei.category_id, set)
    }
    const cur = maxItemOrderByCat.get(ei.category_id) ?? -1
    if (ei.display_order > cur) maxItemOrderByCat.set(ei.category_id, ei.display_order)
  }

  // Build item rows, skipping any picked item whose FR name already lives in
  // the resolved category.
  const nextItemOrderByCat = new Map<string, number>()
  const itemRows: {
    restaurant_id: string
    category_id: string
    name: Record<string, string>
    description: Record<string, string>
    price: number
    image_url: string
    video_url: string | null
    image_source: 'stock'
    is_available: boolean
    display_order: number
  }[] = []
  for (const p of picks) {
    const categoryId = keyToCategoryId.get(p.categoryKey)
    if (!categoryId) continue
    const fr = p.item.name.fr.trim().toLowerCase()
    if (existingItemNamesByCat.get(categoryId)?.has(fr)) continue
    const baseOrder = nextItemOrderByCat.get(categoryId) ?? (maxItemOrderByCat.get(categoryId) ?? -1) + 1
    nextItemOrderByCat.set(categoryId, baseOrder + 1)
    itemRows.push({
      restaurant_id: restaurantId,
      category_id: categoryId,
      name: p.item.name as Record<string, string>,
      description: (p.item.description ?? {}) as Record<string, string>,
      price: p.item.suggested_price_mad,
      image_url: p.item.image_url,
      video_url: p.item.video_url,
      image_source: 'stock',
      is_available: true,
      display_order: baseOrder,
    })
    // Mark as present so a same-name pick later in this batch is also skipped.
    const set = existingItemNamesByCat.get(categoryId) ?? new Set<string>()
    set.add(fr)
    existingItemNamesByCat.set(categoryId, set)
  }

  if (itemRows.length > 0) {
    const { error: itemErr } = await supabase.from('menu_items').insert(itemRows)
    if (itemErr) return { error: itemErr.message }
  }

  return { success: true }
}
