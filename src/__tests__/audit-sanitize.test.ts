import { describe, expect, it } from "vitest"
import {
  ALLOWED_METADATA_KEYS,
  containsPhiPattern,
  maskEmail,
  sanitizeAuditMetadataForDisplay,
  sanitizeAuditMetadataForWrite,
} from "@/lib/audit-sanitize"

describe("ALLOWED_METADATA_KEYS", () => {
  it("covers all 21 known event types", () => {
    expect(Object.keys(ALLOWED_METADATA_KEYS)).toHaveLength(21)
  })
})

describe("maskEmail", () => {
  it("masks the local part while preserving first char and domain", () => {
    expect(maskEmail("jane.doe@pharmacy.ca")).toBe("j***@pharmacy.ca")
    expect(maskEmail("a@b.ca")).toBe("*@b.ca")
  })

  it("handles whitespace and non-email strings safely", () => {
    expect(maskEmail("  jane.doe@pharmacy.ca  ")).toBe("j***@pharmacy.ca")
    expect(maskEmail("not-an-email")).toBe("***")
    expect(maskEmail("@domain.ca")).toBe("***@domain.ca")
  })
})

describe("containsPhiPattern", () => {
  it("flags OHIP numbers, phone numbers, DOBs, emails, and image data URLs", () => {
    expect(containsPhiPattern("1234-567-890 AB")).toBe(true)
    expect(containsPhiPattern("1234567890")).toBe(true)
    expect(containsPhiPattern("416-555-0199")).toBe(true)
    expect(containsPhiPattern("(416) 555-0199")).toBe(true)
    expect(containsPhiPattern("1985-04-12", "note")).toBe(true)
    expect(containsPhiPattern("1985/04/12", "note")).toBe(true)
    expect(containsPhiPattern("data:image/png;base64,AAA")).toBe(true)
    expect(containsPhiPattern("patient@example.com", "pharmacy_name")).toBe(true)
  })

  it("allows UUIDs, 64-hex fingerprints, version dates, and staff email keys", () => {
    expect(containsPhiPattern("550e8400-e29b-41d4-a716-446655440000")).toBe(false)
    expect(containsPhiPattern("a".repeat(64))).toBe(false)
    expect(containsPhiPattern("2026-11-29", "terms_version")).toBe(false)
    expect(containsPhiPattern("2026-11-29", "statement_version")).toBe(false)
    expect(containsPhiPattern("jane@pharmacy.ca", "old_email")).toBe(false)
    expect(containsPhiPattern("jane@pharmacy.ca", "new_email")).toBe(false)
    expect(containsPhiPattern("jane@pharmacy.ca", "invite_email")).toBe(false)
  })
})

describe("sanitizeAuditMetadataForWrite", () => {
  it("enforces per-event allowlist and strips PHI keys", () => {
    const out = sanitizeAuditMetadataForWrite("consent.captured", {
      consent_id: "550e8400-e29b-41d4-a716-446655440000",
      statement_version: "v1",
      capture_method: "signature",
      patient_name: "John Smith",
      ohip: "1234-567-890",
      dob: "1980-01-01",
      drug_name: "Amoxicillin",
      allergies: "Penicillin",
      signature_data: "data:image/png;base64,AAA",
      extra_key: "ignored",
    })
    expect(out).toEqual({
      consent_id: "550e8400-e29b-41d4-a716-446655440000",
      statement_version: "v1",
      capture_method: "signature",
    })
  })

  it("flattens changed arrays and drops PHI-patterned values", () => {
    expect(sanitizeAuditMetadataForWrite("pharmacy.updated", { changed: ["name", "phone"] })).toEqual({
      changed: "name, phone",
    })
    expect(
      sanitizeAuditMetadataForWrite("pharmacy.created", {
        pharmacy_name: "416-555-0199",
        pharmacy_id: "p-1",
      }),
    ).toEqual({
      pharmacy_id: "p-1",
    })
  })

  it("drops null, undefined, and empty values, and coerces scalars to strings", () => {
    expect(
      sanitizeAuditMetadataForWrite("adaptation.performed", {
        service_type: "renewal",
        prescriber_notified: true,
        notification_fingerprint: "b".repeat(64),
      }),
    ).toEqual({
      service_type: "renewal",
      prescriber_notified: "true",
      notification_fingerprint: "b".repeat(64),
    })

    expect(
      sanitizeAuditMetadataForWrite("pharmacy.created", {
        pharmacy_id: "",
        pharmacy_name: null,
      }),
    ).toEqual({})
  })

  it("enforces the 1KB serialized limit", () => {
    const out = sanitizeAuditMetadataForWrite("pharmacy.created", {
      pharmacy_id: "p-1",
      pharmacy_name: "x".repeat(1500),
    })
    expect(Buffer.byteLength(JSON.stringify(out), "utf8")).toBeLessThanOrEqual(1024)
  })
})

describe("sanitizeAuditMetadataForDisplay", () => {
  it("masks staff emails and redacts surviving PHI patterns", () => {
    expect(
      sanitizeAuditMetadataForDisplay("auth.email_change", {
        old_email: "old.user@example.com",
        new_email: "new.user@example.com",
      }),
    ).toEqual({
      old_email: "o***@example.com",
      new_email: "n***@example.com",
    })

    expect(
      sanitizeAuditMetadataForDisplay("team.invite_created", {
        invite_email: "staff@pharmacy.ca",
        patient_name: "Hidden",
      }),
    ).toEqual({
      invite_email: "s***@pharmacy.ca",
    })

    expect(
      sanitizeAuditMetadataForDisplay("something.future", {
        patient_dob: "1990-01-01",
        drug_name: "Tylenol",
        allergies: "Sulfa",
        signature_data: "data:image/png;base64,AAA",
        safe_ref: "1234-567-890",
        good_field: "ok",
      }),
    ).toEqual({
      safe_ref: "[REDACTED]",
      good_field: "ok",
    })
  })

  it("handles null or undefined metadata safely", () => {
    expect(sanitizeAuditMetadataForDisplay("auth.login", null)).toEqual({})
    expect(sanitizeAuditMetadataForDisplay("auth.login", undefined)).toEqual({})
  })
})
