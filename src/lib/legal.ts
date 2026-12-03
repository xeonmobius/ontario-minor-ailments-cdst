export const LEGAL_VERSION = "2026-12-02"
export const LEGAL_EFFECTIVE_DATE = "December 2, 2026"

export const TERMS_REQUIRED_ERROR =
  "You must agree to the Terms of Service, Privacy Policy, and Clinical Responsibility Notice to create an account."

export function hasAcceptedTerms(formData: FormData): boolean {
  return formData.get("acceptTerms") === "on"
}
