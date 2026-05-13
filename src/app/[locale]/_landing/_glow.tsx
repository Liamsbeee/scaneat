/** Soft atmospheric gradient orbs behind a section. Pure CSS, no JS, no
 *  perf cost. Three variants to vary the warm palette across the page. */

interface Props {
  variant?: 'warm' | 'cool' | 'subtle'
  className?: string
}

export function Glow({ variant = 'warm', className = '' }: Props) {
  const orbs = {
    warm:   { a: 'rgba(201, 80, 28, 0.18)',  b: 'rgba(217, 119, 6, 0.12)', c: 'rgba(255, 255, 255, 0.05)' },
    cool:   { a: 'rgba(15, 76, 92, 0.14)',   b: 'rgba(201, 80, 28, 0.10)', c: 'rgba(255, 255, 255, 0.04)' },
    subtle: { a: 'rgba(201, 80, 28, 0.08)',  b: 'rgba(217, 119, 6, 0.06)', c: 'rgba(255, 255, 255, 0.03)' },
  }[variant]

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        className="absolute -start-32 -top-32 h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{ background: orbs.a }}
      />
      <div
        className="absolute -end-32 top-1/3 h-[24rem] w-[24rem] rounded-full blur-3xl"
        style={{ background: orbs.b }}
      />
      <div
        className="absolute bottom-0 start-1/2 h-[20rem] w-[20rem] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: orbs.c }}
      />
    </div>
  )
}
