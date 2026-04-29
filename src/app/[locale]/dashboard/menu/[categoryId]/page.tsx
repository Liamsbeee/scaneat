import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { ItemsBoard } from './_items-board'
import { ItemDialog } from './_item-dialog'

export default async function CategoryItemsPage({
  params,
}: {
  params: Promise<{ locale: string; categoryId: string }>
}) {
  const { locale, categoryId } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, default_locale, currency')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (!restaurant) redirect(`/${locale}/onboarding`)

  const defaultLocale = (['ar-MA', 'fr', 'en'] as const).includes(
    restaurant.default_locale as 'ar-MA' | 'fr' | 'en',
  )
    ? (restaurant.default_locale as 'ar-MA' | 'fr' | 'en')
    : 'fr'

  const { data: category } = await supabase
    .from('menu_categories')
    .select('id, name, restaurant_id')
    .eq('id', categoryId)
    .maybeSingle()
  if (!category || category.restaurant_id !== restaurant.id) notFound()

  const { data: items } = await supabase
    .from('menu_items')
    .select('id, name, description, price, image_url, is_available, display_order')
    .eq('category_id', categoryId)
    .order('display_order')

  const categoryName = (category.name as Record<string, string>)[defaultLocale]
    || Object.values((category.name ?? {}) as Record<string, string>).find((v) => v && v.trim())
    || 'Category'

  return (
    <div className="space-y-6">
      <Link
        href={`/${locale}/dashboard/menu`}
        className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Back to menu
      </Link>

      <PageHeader
        title={categoryName}
        description="Items in this category. Drag to reorder."
        actions={
          <ItemDialog
            categoryId={categoryId}
            restaurantId={restaurant.id}
            defaultLocale={defaultLocale}
            currency={restaurant.currency}
            trigger={<Button><Plus className="h-4 w-4" /> New item</Button>}
          />
        }
      />

      <ItemsBoard
        categoryId={categoryId}
        restaurantId={restaurant.id}
        defaultLocale={defaultLocale}
        currency={restaurant.currency}
        initialItems={(items ?? []).map((i) => ({
          id: i.id,
          name: (i.name ?? {}) as Record<string, string>,
          description: (i.description ?? {}) as Record<string, string>,
          price: Number(i.price),
          image_url: i.image_url,
          is_available: i.is_available,
        }))}
      />
    </div>
  )
}
