import { timingSafeEqual } from "crypto"

/**
 * Beta gate. Sign-up is by access code only: the owner sets BETA_ACCESS_CODE.
 * Fails closed — with no code configured, nobody can sign up.
 */
export function betaAccessConfigured(): boolean {
  return Boolean(process.env.BETA_ACCESS_CODE)
}

export function betaCodeMatches(input: string): boolean {
  const expected = (process.env.BETA_ACCESS_CODE ?? "").trim()
  if (!expected) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(input.trim())
  return a.length === b.length && timingSafeEqual(a, b)
}

export const BETA_CODE_WRONG = "That access code isn't right. Ask the pharmacist who invited you."
export const BETA_CLOSED = "Beta sign-up is closed right now. No access code is configured."
