import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { MembersTable } from './_members-table'
import { InviteDialog } from './_invite-dialog'

export default async function StaffPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.rpc('get_member_emails', { p_restaurant_id: restaurant.id }),
    supabase
      .from('restaurant_invites')
      .select('id, email, role, expires_at, created_at')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false }),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Invite kitchen and waiter staff to your restaurant."
        actions={
          <InviteDialog
            restaurantId={restaurant.id}
            trigger={<Button><Plus className="h-4 w-4" /> Invite</Button>}
          />
        }
      />
      <MembersTable members={members ?? []} invites={invites ?? []} />
    </div>
  )
}
