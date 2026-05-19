import { Printer, ArrowRight, Smartphone, Check } from 'lucide-react'

export function PosIntegration() {
  return (
    <section id="pos-integration" className="border-b border-border bg-bg">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-accent">Compatibilité</p>
          <h2 className="font-display text-4xl font-medium leading-tight tracking-tight text-fg md:text-5xl">
            Marche avec votre caisse actuelle.
          </h2>
          <p className="mt-3 text-fg-muted">
            Vous gardez votre caisse, vos serveurs, votre imprimante de cuisine. ScanEat ajoute juste le QR code sur les tables.
          </p>
        </div>

        <div className="mt-14 grid items-center gap-10 md:grid-cols-2">
          {/* Diagram */}
          <div className="relative">
            <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-tr from-accent/15 to-transparent blur-3xl" />
            <div className="grid grid-cols-1 gap-4">
              <DiagramStep icon={<Smartphone className="h-5 w-5" />} title="Client" sub="Scanne le QR, commande depuis son téléphone" tone="accent" />
              <Arrow />
              <DiagramStep icon={<span className="text-base font-bold">SE</span>} title="ScanEat" sub="Reçoit la commande et l'envoie à votre imprimante" tone="info" />
              <Arrow />
              <DiagramStep icon={<Printer className="h-5 w-5" />} title="Votre imprimante de cuisine" sub="Le ticket sort exactement comme aujourd'hui" tone="success" />
            </div>
          </div>

          {/* Bullets */}
          <div>
            <ul className="space-y-4">
              <Bullet>
                <strong className="text-fg">Aucun changement de caisse.</strong>{' '}
                Vos serveurs continuent à utiliser Clyo, Sagatec, Solucash ou votre caisse actuelle pour encaisser.
              </Bullet>
              <Bullet>
                <strong className="text-fg">Imprimante de cuisine existante.</strong>{' '}
                Compatible avec Epson TM-T20, Xprinter XP-58/XP-80 et toute imprimante ESC/POS (USB ou réseau).
              </Bullet>
              <Bullet>
                <strong className="text-fg">Installation en 10 minutes.</strong>{' '}
                Téléchargez ScanEat Bridge sur le PC de la caisse, entrez le code à 6 caractères, choisissez votre imprimante.
              </Bullet>
              <Bullet>
                <strong className="text-fg">Mode validation.</strong>{' '}
                {`Activez l'approbation manuelle — chaque commande attend votre validation avant d'imprimer en cuisine.`}
              </Bullet>
            </ul>

            <div className="mt-8 flex flex-wrap gap-3 text-xs font-medium text-fg-muted">
              <Chip>Epson</Chip>
              <Chip>Xprinter</Chip>
              <Chip>Clyo</Chip>
              <Chip>Sagatec</Chip>
              <Chip>Solucash</Chip>
              <Chip>+ toute caisse</Chip>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function DiagramStep({ icon, title, sub, tone }: { icon: React.ReactNode; title: string; sub: string; tone: 'accent' | 'info' | 'success' }) {
  const toneClass =
    tone === 'accent' ? 'bg-accent text-white' :
    tone === 'info' ? 'bg-info text-white' :
    'bg-success text-white'
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${toneClass}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-fg">{title}</p>
        <p className="text-xs text-fg-muted">{sub}</p>
      </div>
    </div>
  )
}

function Arrow() {
  return (
    <div className="flex justify-center text-fg-muted">
      <ArrowRight className="h-5 w-5 rotate-90" />
    </div>
  )
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <p className="text-sm leading-relaxed text-fg-muted">{children}</p>
    </li>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-border bg-bg px-3 py-1">{children}</span>
}
