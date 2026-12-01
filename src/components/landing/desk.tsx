"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

/**
 * The two finished documents on the counter. Wide screens show both sheets
 * side by side; on a phone one sheet sits in front and a toggle swaps them.
 */
export function Desk({ rx, letter }: { rx: React.ReactNode; letter: React.ReactNode }) {
  const [front, setFront] = useState<"rx" | "letter">("rx")

  return (
    <div className="px-4 pt-3 lg:px-12 lg:pt-3">
      <div className="relative isolate mx-auto flex h-[510px] w-full max-w-[552px] overflow-hidden lg:h-[clamp(466px,calc(100svh-412px),488px)] lg:overflow-visible lg:w-auto lg:max-w-none lg:justify-center lg:gap-6">
        {/* A blank sheet tucked behind the pair. */}
        <div
          aria-hidden
          className="absolute inset-x-5 top-4 bottom-1 z-0 rotate-[1.2deg] rounded bg-card/85 lg:inset-x-8 lg:top-5 lg:bottom-2 lg:rotate-[0.6deg]"
        />
        <Sheet className={front === "rx" ? "z-10" : "z-0 -rotate-2 scale-[0.97] lg:z-10 lg:-rotate-1"}>
          {rx}
        </Sheet>
        <Sheet
          className={
            front === "letter"
              ? "z-10"
              : "z-0 rotate-2 scale-[0.97] opacity-60 lg:z-10 lg:rotate-[1.5deg] lg:opacity-100"
          }
        >
          {letter}
        </Sheet>
      </div>
      <div className="mx-auto mt-3 flex w-full max-w-[552px] gap-1 lg:hidden" role="group" aria-label="Which document to show">
        <SwapButton active={front === "rx"} onClick={() => setFront("rx")}>
          Prescription
        </SwapButton>
        <SwapButton active={front === "letter"} onClick={() => setFront("letter")}>
          Doctor’s letter
        </SwapButton>
      </div>
    </div>
  )
}

function SwapButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-11 rounded-md px-3.5 text-sm font-medium outline-none motion-safe:transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:border-ring sm:h-9",
        active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  )
}

function Sheet({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <article
      className={cn(
        "absolute inset-0 flex flex-col rounded bg-card px-6 pt-6 pb-5 font-serif text-foreground shadow-[0_20px_44px_-22px_rgba(28,43,43,0.45),0_1px_0_rgba(28,43,43,0.08)] transition-transform duration-300 ease-out motion-reduce:transition-none sm:px-8",
        "lg:static lg:w-[min(552px,42vw)] lg:hover:-translate-y-2 lg:hover:rotate-0 lg:hover:shadow-[0_30px_54px_-24px_rgba(28,43,43,0.55),0_1px_0_rgba(28,43,43,0.08)]",
        className,
      )}
    >
      {children}
    </article>
  )
}
