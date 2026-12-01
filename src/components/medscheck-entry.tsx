import { Pill } from "lucide-react"
import { GridTileLink } from "@/components/grid-tile-link"

// Dashboard entry to the MedsCheck Annual workflow, beside the vaccination entry.
export function MedsCheckEntry() {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold tracking-tight">Medication review</h2>
      </div>
      <GridTileLink href="/medscheck" className="flex-row items-center gap-4 p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Pill className="size-5" />
        </div>
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold leading-tight transition-colors group-hover:text-primary">
            MedsCheck Annual
          </span>
          <span className="text-xs text-muted-foreground">
            Enter the review once and fill Ontario&apos;s four MedsCheck forms — acknowledgement, worksheet, medication
            record and prescriber notification.
          </span>
        </div>
        <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">Start →</span>
      </GridTileLink>
    </section>
  )
}
