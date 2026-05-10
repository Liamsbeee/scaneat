import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { CategoriesBoard } from './_categories-board'
import { CategoryDialog } from './_category-dialog'

export default async function MenuPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, default_locale')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  const defaultLocale = (['ar-MA', 'fr', 'en'] as const).includes(
    restaurant.default_locale as 'ar-MA' | 'fr' | 'en',
  )
    ? (restaurant.default_locale as 'ar-MA' | 'fr' | 'en')
    : 'fr'

  const { data: categories } = await supabase
    .from('menu_categories')
    .select('id, name, is_active, display_order')
    .eq('restaurant_id', restaurant.id)
    .order('display_order')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu"
        description="Organize your menu by category. Drag to reorder."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href={`/${locale}/dashboard/menu/templates`}>
                <Sparkles className="h-4 w-4" /> Browse templates
              </Link>
            </Button>
            <CategoryDialog
              restaurantId={restaurant.id}
              defaultLocale={defaultLocale}
              trigger={<Button><Plus className="h-4 w-4" /> New category</Button>}
            />
          </div>
        }
      />
      <CategoriesBoard
        restaurantId={restaurant.id}
        defaultLocale={defaultLocale}
        locale={locale}
        initialCategories={(categories ?? []).map((c) => ({
          id: c.id,
          name: (c.name ?? {}) as Record<string, string>,
          is_active: c.is_active,
          display_order: c.display_order,
        }))}
      />
    </div>
  )
}
