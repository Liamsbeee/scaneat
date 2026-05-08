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

  // Find the caller's restaurant. Owner must own exactly one restaurant at
  // onboarding time; if there are multiple we still target the most recent
  // (last-created), since onboarding is the only place this action runs.
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)

  const restaurantId = restaurants?.[0]?.id
  if (!restaurantId) return { error: 'No restaurant found' }

  // Resolve slugs → { categoryKey, item } pairs from the canonical template.
  const picks: { categoryKey: string; categoryName: { fr: string; 'ar-MA': string }; item: typeof MOROCCO_TEMPLATE[number]['items'][number] & { video_url: string | null } }[] = []
  const slugSet = new Set(slugs)
  for (const cat of MOROCCO_TEMPLATE) {
    for (const item of cat.items) {
      if (slugSet.has(item.slug)) {
        picks.push({ categoryKey: cat.key, categoryName: cat.name, item: item as typeof item & { video_url: string | null } })
      }
    }
  }
  if (picks.length === 0) return { error: 'No matching items' }

  // Find current max display_order for categories so new categories slot
  // after any pre-existing ones (rare but possible if owner skipped, then
  // came back).
  const { data: existing } = await supabase
    .from('menu_categories')
    .select('display_order')
    .eq('restaurant_id', restaurantId)
    .order('display_order', { ascending: false })
    .limit(1)
  const baseCategoryOrder = (existing?.[0]?.display_order ?? -1) + 1

  // Insert one row per distinct categoryKey from the picks, in template order.
  const distinctCategories: { key: string; name: { fr: string; 'ar-MA': string } }[] = []
  for (const cat of MOROCCO_TEMPLATE) {
    if (picks.some(p => p.categoryKey === cat.key)) {
      distinctCategories.push({ key: cat.key, name: cat.name })
    }
  }

  const categoryRows = distinctCategories.map((c, idx) => ({
    restaurant_id: restaurantId,
    name: c.name as Record<string, string>,
    display_order: baseCategoryOrder + idx,
    is_active: true,
  }))
  const { data: insertedCategories, error: catErr } = await supabase
    .from('menu_categories')
    .insert(categoryRows)
    .select('id, display_order')
  if (catErr || !insertedCategories) return { error: catErr?.message ?? 'Failed to create categories' }

  // Map categoryKey → newly inserted id by display_order index.
  const keyToId = new Map<string, string>()
  distinctCategories.forEach((c, idx) => {
    const matchedId = insertedCategories.find(r => r.display_order === baseCategoryOrder + idx)?.id
    if (matchedId) keyToId.set(c.key, matchedId)
  })

  // Build item rows: per-category display_order resets at 0.
  const itemOrderByKey = new Map<string, number>()
  const itemRows = picks.map(p => {
    const order = itemOrderByKey.get(p.categoryKey) ?? 0
    itemOrderByKey.set(p.categoryKey, order + 1)
    return {
      restaurant_id: restaurantId,
      category_id: keyToId.get(p.categoryKey)!,
      name: p.item.name as Record<string, string>,
      description: (p.item.description ?? {}) as Record<string, string>,
      price: p.item.suggested_price_mad,
      image_url: p.item.image_url,
      video_url: p.item.video_url,
      image_source: 'stock' as const,
      is_available: true,
      display_order: order,
    }
  })

  const { error: itemErr } = await supabase.from('menu_items').insert(itemRows)
  if (itemErr) return { error: itemErr.message }

  return { success: true }
}
