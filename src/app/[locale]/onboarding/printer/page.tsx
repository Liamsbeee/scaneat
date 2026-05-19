import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Printer, ChefHat, Coins, ArrowRight, Download } from 'lucide-react'

export default async function OnboardingPrinterPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${locale}/sign-in`)
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .limit(1)
  if (!restaurants || restaurants.length === 0) redirect(`/${locale}/onboarding`)

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <span className="text-2xl font-bold tracking-tight text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
          <p className="mt-2 text-sm text-fg-muted">Étape 3 sur 3 — Imprimante</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Connectez votre imprimante de cuisine</CardTitle>
            <CardDescription>
              ScanEat envoie chaque commande à votre imprimante existante, exactement comme aujourd&apos;hui. Vos serveurs gardent votre caisse.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Tile icon={<Printer className="h-5 w-5" />} title="J'ai une imprimante" desc="ESC/POS USB ou réseau" />
              <Tile icon={<ChefHat className="h-5 w-5" />} title="J'ai un PC de caisse" desc="Windows 7/10/11" />
              <Tile icon={<Coins className="h-5 w-5" />} title="ScanEat Bridge" desc="App gratuite à installer" />
            </div>

            <div className="rounded-lg border border-accent/30 bg-accent-subtle/30 p-4">
              <p className="text-sm font-medium text-fg">Installation en 10 minutes :</p>
              <ol className="mt-2 space-y-1 text-sm text-fg-muted">
                <li>1. Téléchargez ScanEat Bridge sur le PC de la caisse.</li>
                <li>2. Allez dans <strong>Imprimantes</strong> du tableau de bord.</li>
                <li>3. Cliquez <strong>Ajouter une imprimante</strong> et associez votre imprimante.</li>
              </ol>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild className="flex-1">
                <Link href={`/${locale}/dashboard/printers`}>
                  <Download className="h-4 w-4" />
                  Aller à la page Imprimantes
                </Link>
              </Button>
              <Button asChild variant="secondary" className="flex-1">
                <Link href={`/${locale}/dashboard`}>
                  Passer pour l&apos;instant <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </Button>
            </div>

            <p className="text-center text-xs text-fg-muted">
              Vous pouvez aussi commencer sans imprimante — la commande arrive sur l&apos;écran du dashboard et de la cuisine.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Tile({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg p-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-subtle text-accent">
        {icon}
      </span>
      <p className="mt-2 text-sm font-semibold text-fg">{title}</p>
      <p className="mt-0.5 text-xs text-fg-muted">{desc}</p>
    </div>
  )
}
