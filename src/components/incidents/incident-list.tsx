"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Download, Plus, ShieldAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DEGREE_OF_HARM_OPTIONS,
  INCIDENT_TYPE_OPTIONS,
  LOCAL_STATUS_OPTIONS,
  labelFor,
} from "@/lib/incidents/constants"
import type { IncidentRecord } from "@/types/incidents"

export function IncidentList({
  incidents,
  isOwner,
}: {
  incidents: IncidentRecord[]
  isOwner: boolean
}) {
  const [kindFilter, setKindFilter] = useState<"all" | "incident" | "near_miss">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "under_review" | "closed">("all")

  const filtered = useMemo(() => {
    return incidents.filter((item) => {
      if (kindFilter !== "all" && item.eventKind !== kindFilter) return false
      if (statusFilter !== "all" && item.local.status !== statusFilter) return false
      return true
    })
  }, [incidents, kindFilter, statusFilter])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by event kind"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="all">All event kinds</option>
            <option value="incident">Medication incidents</option>
            <option value="near_miss">Near misses</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="all">All statuses</option>
            {LOCAL_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <>
              <a
                href="/api/incidents/export?format=json"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download className="size-4" />
                Export JSON
              </a>
              <a
                href="/api/incidents/export?format=csv"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download className="size-4" />
                Export CSV
              </a>
            </>
          ) : null}

          <Link href="/incidents/new" className={buttonVariants({ size: "sm" })}>
            <Plus className="size-4" />
            Record Event
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldAlert className="size-5" />
            </div>
            <div>
              <p className="font-medium">No events recorded yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Record medication incidents and near misses with OCP AIMS 15-field documentation.
              </p>
            </div>
            <Link href="/incidents/new" className={buttonVariants({ size: "sm" })}>
              Record your first event
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Link key={item.id} href={`/incidents/${item.id}`} className="block">
              <Card className="transition-colors hover:border-primary/40">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.eventKind === "incident" ? "default" : "secondary"}>
                        {item.eventKind === "incident" ? "Incident" : "Near Miss"}
                      </Badge>
                      <span className="font-medium">
                        {labelFor(INCIDENT_TYPE_OPTIONS, item.incidentType)}
                      </span>
                      <Badge variant="outline">
                        {labelFor(LOCAL_STATUS_OPTIONS, item.local.status)}
                      </Badge>
                      {item.eventKind === "incident" && item.degreeOfHarm ? (
                        <Badge variant="outline">
                          {labelFor(DEGREE_OF_HARM_OPTIONS, item.degreeOfHarm)}
                        </Badge>
                      ) : null}
                      {item.local.isReliefEntry ? (
                        <Badge variant="secondary">Relief staff</Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{item.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.incidentDate} at {item.incidentTime} ·{" "}
                      {item.medications.map((m) => `${m.drugName} ${m.strength}`).join(", ")}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-primary">Open →</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
