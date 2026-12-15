import { csvText, localDateTimeFormatter, toCsv } from "@/lib/csv"
import { HIGHLIGHT_LABEL } from "./constants"
import type { FeedbackExportRow } from "./queries"

const STATUS_LABEL = { new: "New", reviewed: "Reviewed", archived: "Archived" } as const

/**
 * Phone for a spreadsheet. Pakistani numbers in the local form ("0300 1234567"): what owners
 * dial, and Excel keeps it as text. Other numbers stay E.164 behind an apostrophe, because a
 * cell that starts with "+" is read as a formula.
 */
export function phoneForCsv(e164: string | null): string {
  if (!e164) return ""
  const pk = /^\+92(\d{3})(\d{7})$/.exec(e164)
  return pk ? `0${pk[1]} ${pk[2]}` : csvText(e164)
}

/**
 * Feedback as CSV (RFC 4180, CRLF, BOM), one row per message, times in the restaurant's time
 * zone. Holds guest contact details: owners/managers only. Everything a guest typed goes
 * through `csvText` so a comment like "=HYPERLINK(...)" stays text in Excel/Sheets.
 */
export function feedbackCsv(rows: FeedbackExportRow[], timeZone: string): string {
  const at = localDateTimeFormatter(timeZone)
  const header = [
    "Received",
    "Status",
    "Overall",
    "Food",
    "Service",
    "Atmosphere",
    "What stood out",
    "Comment",
    "Name",
    "Phone",
    "Email",
    "Photo",
    "Reviewed",
  ]
  const body = rows.map((f) => [
    at(f.createdAt),
    STATUS_LABEL[f.status],
    f.overall,
    f.food,
    f.service,
    f.atmosphere,
    f.highlights.map((h) => HIGHLIGHT_LABEL[h]).join("; "),
    csvText(f.message),
    csvText(f.contactName),
    phoneForCsv(f.contactPhone),
    csvText(f.contactEmail),
    f.hasPhoto ? "Yes" : "",
    f.reviewedAt ? at(f.reviewedAt) : "",
  ])
  return toCsv([header, ...body])
}
