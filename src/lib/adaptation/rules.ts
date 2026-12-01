import type { AdaptationChange } from "@/types"

/**
 * The Ontario College of Pharmacists' hard limits for adapting and renewing
 * prescriptions, as pure functions. Source: OCP's "Pharmacist Prescribing:
 * Initiating, Adapting and Renewing Prescriptions" guideline and its
 * renewing-reminders page (checked 2026-11-29) — see the spec's §2 table.
 * If the College changes a limit, change it here.
 */

/** "A twelve (12) month supply" — the renewal ceiling alongside the original quantity. */
export const RENEWAL_MAX_DAYS_SUPPLY = 365

/** A renewal message when days supply leaves the 12-month window, null when it is inside. */
export function renewalDaysSupplyError(daysSupply: number): string | null {
  if (!Number.isFinite(daysSupply) || daysSupply < 1) {
    return "Enter the days supply this renewal covers."
  }
  if (daysSupply > RENEWAL_MAX_DAYS_SUPPLY) {
    return "A renewal cannot exceed a 12-month supply of the drug."
  }
  return null
}

/**
 * A warning (not a block) when the renewal quantity exceeds the original
 * prescribed quantity including authorized refills: the app cannot know
 * what was dispensed since, so the "lesser of" limit stays the
 * pharmacist's judgement, confirmed on screen.
 */
export function renewalQuantityWarning(quantity: number, originalTotal: number): string | null {
  return quantity > originalTotal
    ? "This quantity is more than the original prescription authorized. OCP limits a renewal to the lesser of the original quantity or a 12-month supply."
    : null
}

/**
 * True when a controlled-substance renewal is outside the 2-year window
 * from the day the pharmacy received the prescription. The window is
 * calendar years (the guideline's wording), not a day count — a span
 * containing a leap day is 731 days but still inside "2 years". An
 * unparseable date blocks: fail safe rather than assume.
 */
export function csRenewalBlocked(dateReceived: string, today: string): boolean {
  const received = parseLocalDate(dateReceived)
  const now = parseLocalDate(today)
  if (!received || !now) return true
  // Clamp the expiry day to the last day of its month: a Feb 29 receipt
  // expires at the end of Feb 28 two calendar years later, not Mar 1.
  const expiryYear = received.getFullYear() + 2
  const expiryMonth = received.getMonth()
  const lastDay = new Date(expiryYear, expiryMonth + 1, 0).getDate()
  const expiryDay = Math.min(received.getDate(), lastDay)
  return now.getTime() > new Date(expiryYear, expiryMonth, expiryDay).getTime()
}

/**
 * "Adapting a prescription does not include therapeutic substitution", and
 * the drug name is never editable after step 1, so a change is real only
 * when a element's new value is present and differs from the original.
 */
export function adaptationHasChange(changes: AdaptationChange[]): boolean {
  return changes.some((change) => change.to.trim() !== "" && change.to.trim() !== change.from.trim())
}

function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}
