"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const TABS = [
  { label: "Events", href: "/incidents", exact: true },
  { label: "CQI Action Plans", href: "/incidents/cqi", exact: false },
  { label: "Quarterly Meetings", href: "/incidents/meetings", exact: false },
  { label: "Safety Self-Assessments", href: "/incidents/ssa", exact: false },
]

export function IncidentNav() {
  const pathname = usePathname() ?? ""

  return (
    <nav aria-label="Incident management sections" className="mb-6 flex flex-wrap gap-2 border-b pb-3">
      {TABS.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`)

        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
