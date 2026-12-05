const OHIP_LIKE_PATTERN = /\b\d{4}[-\s]?\d{3}[-\s]?\d{3}(?:\s?[A-Za-z]{2})?\b/
const PHONE_PATTERN = /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\b\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i

/**
 * Non-blocking heuristic check to warn staff if a free-text incident
 * description appears to contain direct patient identifiers (OHIP number,
 * phone number, or email address).
 */
export function detectPotentialPhi(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const warnings: string[] = []
  if (OHIP_LIKE_PATTERN.test(trimmed)) {
    warnings.push("Text appears to contain a 10-digit OHIP or health card number.")
  }
  if (PHONE_PATTERN.test(trimmed)) {
    warnings.push("Text appears to contain a phone number.")
  }
  if (EMAIL_PATTERN.test(trimmed)) {
    warnings.push("Text appears to contain an email address.")
  }
  return warnings
}
