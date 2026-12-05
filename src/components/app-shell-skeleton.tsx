import { AppSidebar, MobileNavButton } from "@/components/app-sidebar"

export function AppShellSkeleton({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b bg-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <MobileNavButton />
              <div>
                <h1 className="text-lg font-bold leading-none tracking-tight">{title}</h1>
                {subtitle ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2" aria-hidden="true">
              <div className="h-8 w-32 animate-pulse rounded-md bg-muted" />
              <div className="size-8 animate-pulse rounded-md bg-muted" />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  )
}
