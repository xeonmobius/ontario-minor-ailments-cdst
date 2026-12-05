import { todayIsoToronto } from "@/lib/incidents/validate"

export type SsaDueStatus = "up_to_date" | "due_soon" | "overdue" | "not_recorded"

export function computeNextSsaDueDate(completedDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(completedDate)) return ""
  const [y, m, d] = completedDate.split("-").map(Number)
  const target = new Date(Date.UTC(y + 2, m - 1, d))
  return target.toISOString().slice(0, 10)
}

export function getSsaDueStatus(
  nextDueDate: string | null,
  today = todayIsoToronto(),
): SsaDueStatus {
  if (!nextDueDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
    return "not_recorded"
  }
  if (nextDueDate < today) {
    return "overdue"
  }
  const dueMs = Date.parse(`${nextDueDate}T00:00:00Z`)
  const todayMs = Date.parse(`${today}T00:00:00Z`)
  const daysRemaining = Math.ceil((dueMs - todayMs) / 86_400_000)
  return daysRemaining <= 60 ? "due_soon" : "up_to_date"
}
