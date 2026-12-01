import { afterEach, describe, expect, it, vi } from "vitest"

import { betaAccessConfigured, betaCodeMatches } from "@/lib/beta-access"

describe("beta access code", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("fails closed when no code is configured", () => {
    vi.stubEnv("BETA_ACCESS_CODE", "")
    expect(betaAccessConfigured()).toBe(false)
    expect(betaCodeMatches("")).toBe(false)
    expect(betaCodeMatches("anything")).toBe(false)
  })

  it("accepts the configured code, ignoring surrounding spaces", () => {
    vi.stubEnv("BETA_ACCESS_CODE", "kingston-2026")
    expect(betaAccessConfigured()).toBe(true)
    expect(betaCodeMatches("kingston-2026")).toBe(true)
    expect(betaCodeMatches("  kingston-2026 ")).toBe(true)
  })

  it("rejects wrong, partial and case-changed codes", () => {
    vi.stubEnv("BETA_ACCESS_CODE", "kingston-2026")
    expect(betaCodeMatches("kingston-2025")).toBe(false)
    expect(betaCodeMatches("kingston")).toBe(false)
    expect(betaCodeMatches("Kingston-2026")).toBe(false)
    expect(betaCodeMatches("")).toBe(false)
  })
})
