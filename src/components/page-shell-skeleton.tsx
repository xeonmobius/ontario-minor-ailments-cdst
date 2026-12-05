import { PageShell } from "@/components/page-shell"

export function PageShellSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <PageShell>
      <div className="space-y-6" aria-busy="true" aria-label={label}>
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-64 animate-pulse rounded-xl border bg-card p-6">
          <div className="space-y-4">
            <div className="h-5 w-40 rounded bg-muted" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-10 rounded-md bg-muted" />
              <div className="h-10 rounded-md bg-muted" />
              <div className="h-10 rounded-md bg-muted" />
              <div className="h-10 rounded-md bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
