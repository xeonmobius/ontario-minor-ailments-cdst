import { describe, expect, it } from "vitest"
import {
  adaptationHasChange,
  csRenewalBlocked,
  renewalDaysSupplyError,
  renewalQuantityWarning,
} from "@/lib/adaptation/rules"
import type { AdaptationChangeElement } from "@/types"

const change = (element: AdaptationChangeElement, from: string, to: string) => ({ element, from, to })

describe("renewalDaysSupplyError", () => {
  it("allows exactly 365 days and rejects 366", () => {
    expect(renewalDaysSupplyError(365)).toBeNull()
    expect(renewalDaysSupplyError(366)).toMatch(/12-month/)
  })
  it("rejects zero and negative", () => {
    expect(renewalDaysSupplyError(0)).not.toBeNull()
    expect(renewalDaysSupplyError(-1)).not.toBeNull()
  })
})

describe("renewalQuantityWarning", () => {
  it("is silent when the quantity equals the original total and warns one above", () => {
    expect(renewalQuantityWarning(90, 90)).toBeNull()
    expect(renewalQuantityWarning(91, 90)).toMatch(/original/)
  })
})

describe("csRenewalBlocked", () => {
  it("allows exactly 2 years and blocks one day more", () => {
    expect(csRenewalBlocked("2024-11-29", "2026-11-29")).toBe(false)
    expect(csRenewalBlocked("2024-11-28", "2026-11-29")).toBe(true)
  })
  it("blocks an unparseable date", () => {
    expect(csRenewalBlocked("", "2026-11-29")).toBe(true)
  })
})

describe("adaptationHasChange", () => {
  it("requires at least one real change", () => {
    expect(adaptationHasChange([])).toBe(false)
    expect(adaptationHasChange([change("dose", "10mg", "")])).toBe(false)
    expect(adaptationHasChange([change("dose", "10mg", "10mg")])).toBe(false)
    expect(adaptationHasChange([change("route", "oral", "topical")])).toBe(true)
  })
})
