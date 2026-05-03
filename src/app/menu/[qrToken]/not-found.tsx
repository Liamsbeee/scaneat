export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg p-8 text-center">
      <p className="text-display font-bold text-fg">QR not recognized</p>
      <p className="max-w-md text-fg-muted">
        This QR code may be from a closed restaurant or an old printout. Ask staff for a fresh code.
      </p>
      <a href="https://scaneat.ma" className="mt-4 text-accent hover:underline">scaneat.ma</a>
    </div>
  )
}
