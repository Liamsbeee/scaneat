import { Topbar } from './_landing/_topbar'
import { Hero } from './_landing/_hero'
import { SocialProof } from './_landing/_social-proof'
import { HowItWorks } from './_landing/_how-it-works'
import { Features } from './_landing/_features'
import { Showcase } from './_landing/_showcase'
import { PosIntegration } from './_landing/_pos-integration'
import { Preview } from './_landing/_preview'
import { PricingSaas } from './_landing/_pricing-saas'
import { PricingStands } from './_landing/_pricing-stands'
import { Faq } from './_landing/_faq'
import { CtaFinal } from './_landing/_cta-final'
import { Footer } from './_landing/_footer'

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  return (
    <div className="min-h-screen bg-bg">
      <Topbar locale={locale} />
      <main>
        <Hero locale={locale} />
        <SocialProof />
        <HowItWorks />
        <Features />
        <Showcase />
        <PosIntegration />
        <Preview />
        <PricingSaas locale={locale} />
        <PricingStands />
        <Faq />
        <CtaFinal locale={locale} />
      </main>
      <Footer locale={locale} />
    </div>
  )
}
