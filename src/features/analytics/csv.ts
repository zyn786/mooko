import { toCsv } from "@/lib/csv"
import { EVENT_METRICS, METRICS } from "./metrics"
import type { DayRow } from "./queries"

/** Column order of the export: the daily table's numbers plus the taps it leaves out. */
const COLUMNS = ["visitors", "scans", ...EVENT_METRICS, "feedback"] as const

/**
 * Daily analytics as CSV (RFC 4180, CRLF), oldest day first, with a totals row.
 * Aggregate counts only: no guest data. Starts with a BOM so Excel reads it as UTF-8.
 */
export function analyticsCsv(series: DayRow[]): string {
  const header = ["Date", ...COLUMNS.map((k) => METRICS[k].label)]
  const rows = series.map((d) => [d.day, ...COLUMNS.map((k) => d[k])])
  const totals = ["Total", ...COLUMNS.map((k) => series.reduce((sum, d) => sum + d[k], 0))]
  return toCsv([header, ...rows, totals])
}
