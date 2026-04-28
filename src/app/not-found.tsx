import Link from 'next/link'

export default function GlobalNotFound() {
  return (
    <html lang="fr">
      <body className="bg-bg text-fg antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-display font-bold">404</p>
          <p className="text-fg-muted">This page could not be found.</p>
          <Link href="/" className="text-accent hover:underline">
            Go home
          </Link>
        </div>
      </body>
    </html>
  )
}
