import { RefreshCcw, FilePenLine } from "lucide-react"
import { GridTileLink } from "@/components/grid-tile-link"

export function RenewalEntry() {
  return (
    <GridTileLink href="/renew" className="flex-row items-center gap-4 p-5">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <RefreshCcw className="size-5" />
      </div>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-base font-semibold leading-tight transition-colors group-hover:text-primary">
          Renew a prescription
        </span>
        <span className="text-xs text-muted-foreground">
          Continue an existing prescription for continuity of care — quantity within the College&apos;s limits, prescriber notified.
        </span>
      </div>
      <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">Start →</span>
    </GridTileLink>
  )
}

export function AdaptationEntry() {
  return (
    <GridTileLink href="/adapt" className="flex-row items-center gap-4 p-5">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <FilePenLine className="size-5" />
      </div>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-base font-semibold leading-tight transition-colors group-hover:text-primary">
          Adapt a prescription
        </span>
        <span className="text-xs text-muted-foreground">
          Change the dose, dosage form, regimen or route — therapeutic substitution is never offered.
        </span>
      </div>
      <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">Start →</span>
    </GridTileLink>
  )
}
