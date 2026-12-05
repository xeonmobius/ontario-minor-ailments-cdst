import { AppShellSkeleton } from "@/components/app-shell-skeleton"

export default function AssessLoading() {
  return (
    <AppShellSkeleton
      title="Ontario Minor Ailments"
      subtitle="Clinical Decision Support Tool"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading assessments">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border bg-card p-4"
          >
            <div className="flex items-start gap-3">
              <div className="size-8 shrink-0 rounded-md bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppShellSkeleton>
  )
}
