export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-2xl font-bold tracking-tight text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
        </div>
        {children}
      </div>
    </div>
  )
}
