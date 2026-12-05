"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Plus, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createIncidentAction, updateIncidentAction } from "@/lib/incidents/actions"
import {
  ASSOCIATED_FACTOR_OPTIONS,
  CONTRIBUTING_FACTOR_OPTIONS,
  DEGREE_OF_HARM_OPTIONS,
  DISCOVERED_BY_ROLE_OPTIONS,
  EVENT_KIND_OPTIONS,
  INCIDENT_TYPE_OPTIONS,
  LOCAL_STATUS_OPTIONS,
  MEDICATION_STAGE_OPTIONS,
  PATIENT_AGE_RANGE_OPTIONS,
  PATIENT_GENDER_OPTIONS,
  PRESCRIBER_ROLE_OPTIONS,
  ROUTE_OPTIONS,
} from "@/lib/incidents/constants"
import { detectPotentialPhi } from "@/lib/incidents/phi-warning"
import { todayIsoToronto } from "@/lib/incidents/validate"
import type {
  AssociatedFactor,
  ContributingFactorCategory,
  DegreeOfHarm,
  DiscoveredByRole,
  IncidentCoreInput,
  IncidentEventKind,
  IncidentLocalDetailsInput,
  IncidentLocalStatus,
  IncidentRecord,
  IncidentType,
  MedicationStage,
  PatientAgeRange,
  PatientGender,
  PrescriberRole,
  RouteOfAdministration,
} from "@/types/incidents"

const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

function toggleItem<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function IncidentForm({ existing }: { existing?: IncidentRecord }) {
  const router = useRouter()

  const [core, setCore] = useState<IncidentCoreInput>(() =>
    existing
      ? {
          eventKind: existing.eventKind,
          incidentDate: existing.incidentDate,
          incidentTime: existing.incidentTime,
          patientDob: existing.patientDob,
          patientAgeRange: existing.patientAgeRange,
          patientGender: existing.patientGender,
          incidentType: existing.incidentType,
          discoveredByRole: existing.discoveredByRole,
          prescriberRole: existing.prescriberRole,
          stagesInvolved: existing.stagesInvolved,
          medications: existing.medications.length
            ? existing.medications
            : [{ drugName: "", strength: "", din: "" }],
          routeOfAdministration: existing.routeOfAdministration,
          associatedFactors: existing.associatedFactors,
          degreeOfHarm: existing.degreeOfHarm,
          description: existing.description,
          contributingFactors: existing.contributingFactors,
          actionsTaken: existing.actionsTaken,
        }
      : {
          eventKind: "incident",
          incidentDate: todayIsoToronto(),
          incidentTime: "09:00",
          patientDob: null,
          patientAgeRange: "",
          patientGender: "",
          incidentType: "",
          discoveredByRole: "",
          prescriberRole: "",
          stagesInvolved: [],
          medications: [{ drugName: "", strength: "", din: "" }],
          routeOfAdministration: "",
          associatedFactors: [],
          degreeOfHarm: null,
          description: "",
          contributingFactors: { categories: [], details: "" },
          actionsTaken: "",
        } as unknown as IncidentCoreInput,
  )

  const [dobMode, setDobMode] = useState<"age_range" | "dob">(
    existing?.patientDob ? "dob" : "age_range",
  )

  const [local, setLocal] = useState<IncidentLocalDetailsInput>(() =>
    existing
      ? existing.local
      : {
          status: "open",
          localReferenceCode: "",
          internalNotes: "",
          staffDebriefNotes: "",
          isReliefEntry: false,
          reliefStaffName: "",
          reliefStaffRole: "",
          reliefStaffLicense: "",
        },
  )

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [issues, setIssues] = useState<Array<{ field: string; message: string }>>([])

  const phiWarnings = useMemo(() => detectPotentialPhi(core.description), [core.description])

  function handleEventKindChange(nextKind: IncidentEventKind) {
    setCore((prev) => ({
      ...prev,
      eventKind: nextKind,
      degreeOfHarm: nextKind === "near_miss" ? null : prev.degreeOfHarm,
    }))
  }

  function handleAssociatedFactorToggle(factor: AssociatedFactor) {
    setCore((prev) => {
      if (factor === "none_of_the_above") {
        const hasNone = prev.associatedFactors.includes("none_of_the_above")
        return {
          ...prev,
          associatedFactors: hasNone ? [] : ["none_of_the_above"],
        }
      }
      const withoutNone = prev.associatedFactors.filter((f) => f !== "none_of_the_above")
      return {
        ...prev,
        associatedFactors: toggleItem(withoutNone, factor),
      }
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)
    setIssues([])

    const payloadCore: IncidentCoreInput = {
      ...core,
      patientDob: dobMode === "dob" ? core.patientDob || null : null,
      patientAgeRange: dobMode === "age_range" ? (core.patientAgeRange || null) : null,
      degreeOfHarm: core.eventKind === "near_miss" ? null : core.degreeOfHarm,
    }

    const result = existing
      ? await updateIncidentAction(existing.id, payloadCore, local)
      : await createIncidentAction(payloadCore, local)

    setSubmitting(false)

    if (!result.ok) {
      setErrorMessage(result.error ?? "Unable to save event.")
      setIssues(result.issues ?? [])
      return
    }

    router.push(`/incidents/${result.id}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">
          {existing ? "Edit Medication Event" : "Record Medication Incident or Near Miss"}
        </h1>
        <p className="text-sm text-muted-foreground">
          OCP AIMS 15-field standardized record. Field 12 (Degree of harm) is automatically omitted for near misses.
        </p>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>{errorMessage}</AlertTitle>
          {issues.length > 0 ? (
            <AlertDescription>
              <ul className="mt-1 list-disc pl-4">
                {issues.map((issue, idx) => (
                  <li key={`${issue.field}-${idx}`}>{issue.message}</li>
                ))}
              </ul>
            </AlertDescription>
          ) : null}
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Event Classification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            {EVENT_KIND_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"
              >
                <input
                  type="radio"
                  name="eventKind"
                  value={opt.value}
                  checked={core.eventKind === opt.value}
                  onChange={() => handleEventKindChange(opt.value)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>When &amp; Patient Context (Fields 1–4)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="incidentDate">1. Date of incident</Label>
            <Input
              id="incidentDate"
              type="date"
              value={core.incidentDate}
              onChange={(e) => setCore({ ...core, incidentDate: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="incidentTime">2. Time of incident</Label>
            <Input
              id="incidentTime"
              type="time"
              value={core.incidentTime}
              onChange={(e) => setCore({ ...core, incidentTime: e.target.value })}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label>3. Patient age range or date of birth</Label>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setDobMode("age_range")}
                  className={dobMode === "age_range" ? "font-semibold text-primary underline" : "text-muted-foreground"}
                >
                  Use age range (recommended)
                </button>
                <button
                  type="button"
                  onClick={() => setDobMode("dob")}
                  className={dobMode === "dob" ? "font-semibold text-primary underline" : "text-muted-foreground"}
                >
                  Use DOB
                </button>
              </div>
            </div>

            {dobMode === "age_range" ? (
              <select
                aria-label="Patient age range"
                value={core.patientAgeRange ?? ""}
                onChange={(e) =>
                  setCore({
                    ...core,
                    patientAgeRange: (e.target.value || null) as PatientAgeRange | null,
                  })
                }
                className={SELECT_CLASS}
              >
                <option value="">Select age range...</option>
                {PATIENT_AGE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                aria-label="Patient date of birth"
                type="date"
                value={core.patientDob ?? ""}
                onChange={(e) => setCore({ ...core, patientDob: e.target.value || null })}
              />
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="patientGender">4. Patient gender</Label>
            <select
              id="patientGender"
              value={core.patientGender}
              onChange={(e) => setCore({ ...core, patientGender: e.target.value as PatientGender | "" })}
              className={SELECT_CLASS}
            >
              <option value="">Select gender...</option>
              {PATIENT_GENDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Event Details &amp; Medications (Fields 5–12)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="incidentType">5. Type of incident</Label>
              <select
                id="incidentType"
                value={core.incidentType}
                onChange={(e) => setCore({ ...core, incidentType: e.target.value as IncidentType | "" })}
                className={SELECT_CLASS}
              >
                <option value="">Select type...</option>
                {INCIDENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="discoveredByRole">6. Discovered by</Label>
              <select
                id="discoveredByRole"
                value={core.discoveredByRole}
                onChange={(e) =>
                  setCore({ ...core, discoveredByRole: e.target.value as DiscoveredByRole | "" })
                }
                className={SELECT_CLASS}
              >
                <option value="">Select role...</option>
                {DISCOVERED_BY_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prescriberRole">7. Prescriber role</Label>
              <select
                id="prescriberRole"
                value={core.prescriberRole}
                onChange={(e) =>
                  setCore({ ...core, prescriberRole: e.target.value as PrescriberRole | "" })
                }
                className={SELECT_CLASS}
              >
                <option value="">Select prescriber...</option>
                {PRESCRIBER_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>8. Medication system stages involved</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MEDICATION_STAGE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={core.stagesInvolved.includes(opt.value)}
                    onChange={() =>
                      setCore((prev) => ({
                        ...prev,
                        stagesInvolved: toggleItem<MedicationStage>(prev.stagesInvolved, opt.value),
                      }))
                    }
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>9. Medications involved</Label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  setCore((prev) => ({
                    ...prev,
                    medications: [...prev.medications, { drugName: "", strength: "", din: "" }],
                  }))
                }
              >
                <Plus className="size-3.5" />
                Add medication
              </Button>
            </div>
            <div className="space-y-2">
              {core.medications.map((med, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_140px_auto]">
                  <Input
                    aria-label={`Medication ${idx + 1} drug name`}
                    placeholder="Drug name"
                    value={med.drugName}
                    onChange={(e) => {
                      const next = [...core.medications]
                      next[idx] = { ...next[idx], drugName: e.target.value }
                      setCore({ ...core, medications: next })
                    }}
                  />
                  <Input
                    aria-label={`Medication ${idx + 1} strength`}
                    placeholder="Strength (e.g. 500 mg)"
                    value={med.strength}
                    onChange={(e) => {
                      const next = [...core.medications]
                      next[idx] = { ...next[idx], strength: e.target.value }
                      setCore({ ...core, medications: next })
                    }}
                  />
                  <Input
                    aria-label={`Medication ${idx + 1} DIN`}
                    placeholder="8-digit DIN"
                    value={med.din}
                    onChange={(e) => {
                      const next = [...core.medications]
                      next[idx] = { ...next[idx], din: e.target.value }
                      setCore({ ...core, medications: next })
                    }}
                  />
                  {core.medications.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove medication ${idx + 1}`}
                      onClick={() =>
                        setCore((prev) => ({
                          ...prev,
                          medications: prev.medications.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="routeOfAdministration">10. Route of administration</Label>
            <select
              id="routeOfAdministration"
              value={core.routeOfAdministration}
              onChange={(e) =>
                setCore({
                  ...core,
                  routeOfAdministration: e.target.value as RouteOfAdministration | "",
                })
              }
              className={SELECT_CLASS}
            >
              <option value="">Select route...</option>
              {ROUTE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>11. Associated factors</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ASSOCIATED_FACTOR_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={core.associatedFactors.includes(opt.value)}
                    onChange={() => handleAssociatedFactorToggle(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {core.eventKind === "incident" ? (
            <div className="space-y-1.5">
              <Label htmlFor="degreeOfHarm">12. Degree of harm to patient</Label>
              <select
                id="degreeOfHarm"
                value={core.degreeOfHarm ?? ""}
                onChange={(e) =>
                  setCore({
                    ...core,
                    degreeOfHarm: (e.target.value || null) as DegreeOfHarm | null,
                  })
                }
                className={SELECT_CLASS}
              >
                <option value="">Select degree of harm...</option>
                {DEGREE_OF_HARM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Narrative, Cause Analysis &amp; Actions (Fields 13–15)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="description">13. Incident description</Label>
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
              Do not enter patient names, OHIP numbers, phone numbers, or other personal identifiers.
            </div>
            <Textarea
              id="description"
              rows={4}
              value={core.description}
              onChange={(e) => setCore({ ...core, description: e.target.value })}
              placeholder="Describe what happened without patient identifiers..."
            />
            {phiWarnings.length > 0 ? (
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertTitle>Possible personal identifier detected</AlertTitle>
                <AlertDescription>
                  {phiWarnings.map((w) => (
                    <div key={w}>{w}</div>
                  ))}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>14. Contributing factors</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CONTRIBUTING_FACTOR_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={core.contributingFactors.categories.includes(opt.value)}
                    onChange={() =>
                      setCore((prev) => ({
                        ...prev,
                        contributingFactors: {
                          ...prev.contributingFactors,
                          categories: toggleItem<ContributingFactorCategory>(
                            prev.contributingFactors.categories,
                            opt.value,
                          ),
                        },
                      }))
                    }
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            <Textarea
              aria-label="Contributing factor details"
              rows={3}
              value={core.contributingFactors.details}
              onChange={(e) =>
                setCore((prev) => ({
                  ...prev,
                  contributingFactors: { ...prev.contributingFactors, details: e.target.value },
                }))
              }
              placeholder="Describe underlying workflow or system contributing factors..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="actionsTaken">15. Actions taken at pharmacy level</Label>
            <Textarea
              id="actionsTaken"
              rows={3}
              value={core.actionsTaken}
              onChange={(e) => setCore({ ...core, actionsTaken: e.target.value })}
              placeholder="Immediate patient follow-up and pharmacy-level corrective actions..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Local-Only Operational Notes &amp; Relief Staff Attribution</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="localStatus">Workflow status</Label>
              <select
                id="localStatus"
                value={local.status}
                onChange={(e) =>
                  setLocal({ ...local, status: e.target.value as IncidentLocalStatus })
                }
                className={SELECT_CLASS}
              >
                {LOCAL_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="localRef">Local reference code (optional)</Label>
              <Input
                id="localRef"
                value={local.localReferenceCode}
                onChange={(e) => setLocal({ ...local, localReferenceCode: e.target.value })}
                placeholder="Internal log #"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="internalNotes">Internal management notes (never exported to NIDR)</Label>
            <Textarea
              id="internalNotes"
              rows={2}
              value={local.internalNotes}
              onChange={(e) => setLocal({ ...local, internalNotes: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staffDebriefNotes">Staff debrief notes (never exported to NIDR)</Label>
            <Textarea
              id="staffDebriefNotes"
              rows={2}
              value={local.staffDebriefNotes}
              onChange={(e) => setLocal({ ...local, staffDebriefNotes: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={local.isReliefEntry}
              onChange={(e) => setLocal({ ...local, isReliefEntry: e.target.checked })}
            />
            Recorded by or involving relief staff (without a primary-site account)
          </label>

          {local.isReliefEntry ? (
            <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-3">
              <Input
                aria-label="Relief staff name"
                placeholder="Relief staff name"
                value={local.reliefStaffName}
                onChange={(e) => setLocal({ ...local, reliefStaffName: e.target.value })}
              />
              <Input
                aria-label="Relief staff role"
                placeholder="Role (e.g. Relief Pharmacist)"
                value={local.reliefStaffRole}
                onChange={(e) => setLocal({ ...local, reliefStaffRole: e.target.value })}
              />
              <Input
                aria-label="Relief staff OCP licence"
                placeholder="OCP licence # (optional)"
                value={local.reliefStaffLicense}
                onChange={(e) => setLocal({ ...local, reliefStaffLicense: e.target.value })}
              />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : existing ? "Save Changes" : "Record Event"}
        </Button>
      </div>
    </form>
  )
}
