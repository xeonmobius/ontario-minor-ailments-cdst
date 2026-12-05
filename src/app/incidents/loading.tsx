import { AppShellSkeleton } from "@/components/app-shell-skeleton"
import { IncidentNav } from "@/components/incidents/incident-nav"

export default function IncidentsLoading() {
  return (
    <AppShellSkeleton
      title="Incident Reporting"
      subtitle="OCP AIMS medication safety & quality improvement"
    >
      <IncidentNav />
      <div className="space-y-4" aria-busy="true" aria-label="Loading incident reports">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <div className="h-9 w-40 animate-pulse rounded-lg bg-muted" />
            <div className="h-9 w-36 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border bg-card p-4"
            >
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <div className="h-5 w-16 rounded-full bg-muted" />
                  <div className="h-5 w-44 rounded bg-muted" />
                </div>
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-3 w-1/3 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShellSkeleton>
  )
}
