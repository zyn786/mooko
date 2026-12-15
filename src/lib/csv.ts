/** Byte order mark: makes Excel read the file as UTF-8 (Urdu names, ★, —). */
const BOM = "﻿"

export type CsvValue = string | number | null | undefined

/** One RFC 4180 field: quoted when it holds a comma, quote or line break. */
export function csvCell(value: CsvValue): string {
  const s = value == null ? "" : String(value)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * Text that someone else typed (a guest's comment or name). Spreadsheets run a cell that starts
 * with = + - @ (or a tab / carriage return before one) as a formula, so those get a leading
 * apostrophe and are shown as text (CSV/formula injection, OWASP).
 */
export function csvText(value: string | null | undefined): string {
  if (!value) return ""
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

/** Rows → CSV with a BOM and CRLF line ends (what Excel expects). */
export function toCsv(rows: CsvValue[][]): string {
  return BOM + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n"
}

/** "2026-12-12 14:05" in the given IANA time zone (sorts as text, Excel reads it as a date). */
export function localDateTimeFormatter(timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
  return (iso: string) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
  }
}
