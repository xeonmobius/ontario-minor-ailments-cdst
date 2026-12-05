import { AppShellSkeleton } from "@/components/app-shell-skeleton"

export default function VaccinateLoading() {
  return (
    <AppShellSkeleton
      title="Vaccinations"
      subtitle="Pharmacist injecting-agent authority — Ontario"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading vaccinations">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border bg-card p-4"
          >
            <div className="space-y-2.5">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="flex gap-1.5">
                <div className="h-4 w-20 rounded bg-muted" />
                <div className="h-4 w-14 rounded bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppShellSkeleton>
  )
}
