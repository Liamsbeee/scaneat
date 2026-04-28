import { notFound } from 'next/navigation'
import {
  ShoppingBag, Plus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { FormField } from '@/components/shared/form-field'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'

export default async function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production') notFound()

  return (
    <div className="min-h-screen bg-bg p-8">
      <div className="mx-auto max-w-4xl space-y-16">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-display font-bold text-fg">ScanEat Design System</h1>
            <p className="mt-2 text-fg-muted">Component showcase — dev only</p>
          </div>
          <div className="flex gap-2">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
        </div>

        {/* Colors */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Color Palette</h2>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'bg', cls: 'bg-bg border' },
              { label: 'surface', cls: 'bg-surface border' },
              { label: 'accent', cls: 'bg-accent' },
              { label: 'teal', cls: 'bg-teal' },
              { label: 'success', cls: 'bg-success' },
              { label: 'warning', cls: 'bg-warning' },
              { label: 'danger', cls: 'bg-danger' },
              { label: 'info', cls: 'bg-info' },
            ].map(({ label, cls }) => (
              <div key={label} className="flex flex-col gap-1">
                <div className={`h-12 rounded-sm ${cls}`} />
                <p className="text-xs text-fg-muted">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-fg">Typography</h2>
          <p className="text-display text-fg">Display — 48px tight</p>
          <p className="text-3xl text-fg">Heading 3xl — restaurant name</p>
          <p className="text-2xl text-fg">Heading 2xl — section title</p>
          <p className="text-xl text-fg">Heading xl</p>
          <p className="text-lg text-fg">Large body</p>
          <p className="text-base text-fg">Base body — 1rem / 1.6 line-height</p>
          <p className="text-sm text-fg-muted">Small / muted — helper text, labels</p>
          <p className="text-xs text-fg-subtle">Extra small — badges, timestamps</p>
          <p className="nums text-3xl text-fg">1,234.50 MAD — tabular nums</p>
          <p className="text-lg" dir="rtl" lang="ar">نص عربي — IBM Plex Sans Arabic</p>
        </section>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Buttons</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button disabled>Disabled</Button>
            <Button variant="secondary" disabled>Disabled secondary</Button>
            <Button variant="primary"><Plus className="h-4 w-4" /> With icon</Button>
          </div>
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Badges</h2>
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="accent">Accent</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="danger">Danger</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Inputs</h2>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Email address" hint="We'll never share your email">
              <Input type="email" placeholder="you@example.com" />
            </FormField>
            <FormField label="Password" error="Password must be at least 8 characters">
              <Input type="password" placeholder="••••••••" error />
            </FormField>
          </div>
          <Input placeholder="Plain input without FormField wrapper" />
          <Input disabled placeholder="Disabled input" />
        </section>

        {/* Cards */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Cards</h2>
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total orders" value="1,284" delta={{ value: '12% vs last week', positive: true }} icon={ShoppingBag} />
            <StatCard label="Revenue" value="48,320 MAD" delta={{ value: '3% vs last week', positive: false }} />
            <StatCard label="Avg ticket" value="37.60 MAD" />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
              <CardDescription>Card description goes here — keep it concise.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-fg-muted">Card content area with 24px padding.</p>
            </CardContent>
          </Card>
        </section>

        {/* Skeletons */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Skeletons</h2>
          <div className="grid grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <Card key={i}>
                <CardContent className="p-5 space-y-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-8 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Empty States */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Empty States</h2>
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            description="Orders will appear here once customers start scanning QR codes."
            action={{ label: 'View menu preview', onClick: () => {} }}
          />
        </section>

        {/* PageHeader */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-fg">Page Header</h2>
          <div className="rounded-md border border-border p-6">
            <PageHeader
              title="Menu management"
              description="Add, edit, and organize your menu items."
              actions={
                <>
                  <Button variant="secondary" size="sm">Export</Button>
                  <Button size="sm"><Plus className="h-4 w-4" /> Add item</Button>
                </>
              }
            />
          </div>
        </section>

      </div>
    </div>
  )
}
