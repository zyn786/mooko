import { escapeHtml } from "@/lib/email-escape"

/**
 * The shared email shell (brand tokens from CLAUDE.md). Templates describe content as blocks;
 * this renders the HTML and the plain-text version from the same blocks, escaping every value.
 * Pure: also used by scripts/email/auth-templates.ts to build the Supabase Auth template.
 */

export type EmailBlock =
  | { kind: "text"; text: string }
  /** One-time code, large and monospaced. */
  | { kind: "code"; code: string }
  | { kind: "button"; label: string; href: string }
  | { kind: "rows"; rows: [label: string, value: string][] }
  | { kind: "stats"; stats: { label: string; value: string; change?: string | null }[] }
  | { kind: "steps"; steps: string[] }
  /** Small grey print. */
  | { kind: "note"; text: string }

export type EmailContent = {
  /** Inbox preview line (hidden in the body). */
  preheader: string
  title: string
  blocks: EmailBlock[]
  /** Why the person gets this email. */
  footer: string
  /** Marketing email (broadcasts): a one-tap unsubscribe link under the footer. */
  unsubscribe?: { label: string; href: string }
}

const C = {
  black: "#111111",
  lime: "#C7F36B",
  white: "#FFFFFF",
  bg: "#F7F7F5",
  soft: "#F0F0ED",
  border: "#E7E7E3",
  muted: "#6B6B6B",
}
const FONT = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const HEADING = "'Plus Jakarta Sans',Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const MONO = "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"

/**
 * https URLs, http for local development, or a URL starting with the Supabase template variable
 * {{ .SiteURL }}. Supabase variables such as {{ .TokenHash }} may appear anywhere after the start.
 */
const HREF_RE =
  /^(?:https:\/\/|http:\/\/(?:localhost|127\.0\.0\.1)[:/]|\{\{ \.SiteURL \}\})(?:[^\s"'<>{}]|\{\{ \.[A-Za-z]+ \}\})*$/
function checkHref(href: string): string {
  if (HREF_RE.test(href)) return href
  throw new Error(`Email link must be https: ${href}`)
}

function blockHtml(block: EmailBlock): string {
  switch (block.kind) {
    case "text":
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${C.black}">${escapeHtml(block.text)}</p>`
    case "note":
      return `<p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:${C.muted}">${escapeHtml(block.text)}</p>`
    case "code":
      return `<p style="margin:8px 0 24px;padding:16px;background:${C.soft};border-radius:12px;text-align:center;font-family:${MONO};font-size:32px;font-weight:700;letter-spacing:0.3em;color:${C.black}">${escapeHtml(block.code)}</p>`
    case "button":
      return `<p style="margin:8px 0 24px"><a href="${escapeHtml(checkHref(block.href))}" style="display:inline-block;background:${C.black};color:${C.white};font-weight:600;font-size:15px;line-height:48px;padding:0 24px;border-radius:12px;text-decoration:none">${escapeHtml(block.label)}</a></p>`
    case "rows":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${block.rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:10px 0;font-size:13px;color:${C.muted};border-bottom:1px solid ${C.border}">${escapeHtml(k)}</td><td style="padding:10px 0;font-size:13px;color:${C.black};border-bottom:1px solid ${C.border};text-align:right">${escapeHtml(v)}</td></tr>`,
        )
        .join("")}</table>`
    case "stats": {
      // Two per row: readable on a 320px phone without media queries.
      const cells = block.stats.map(
        (s) =>
          `<td width="50%" style="padding:6px;vertical-align:top"><div style="background:${C.soft};border-radius:12px;padding:14px"><div style="font-size:13px;color:${C.muted}">${escapeHtml(s.label)}</div><div style="font-family:${HEADING};font-size:22px;font-weight:700;color:${C.black};margin-top:4px">${escapeHtml(s.value)}</div>${s.change ? `<div style="font-size:12px;color:${C.muted};margin-top:2px">${escapeHtml(s.change)}</div>` : ""}</div></td>`,
      )
      const rows: string[] = []
      for (let i = 0; i < cells.length; i += 2) rows.push(`<tr>${cells[i]}${cells[i + 1] ?? '<td width="50%"></td>'}</tr>`)
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;table-layout:fixed">${rows.join("")}</table>`
    }
    case "steps":
      return `<ol style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.6;color:${C.black}">${block.steps
        .map((s) => `<li style="margin:0 0 6px">${escapeHtml(s)}</li>`)
        .join("")}</ol>`
  }
}

function blockText(block: EmailBlock): string {
  switch (block.kind) {
    case "text":
    case "note":
      return block.text
    case "code":
      return block.code
    case "button":
      return `${block.label}: ${block.href}`
    case "rows":
      return block.rows.map(([k, v]) => `${k}: ${v}`).join("\n")
    case "stats":
      return block.stats.map((s) => `${s.label}: ${s.value}${s.change ? ` (${s.change})` : ""}`).join("\n")
    case "steps":
      return block.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")
  }
}

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(content.title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}">
<tr><td style="padding:32px 16px;font-family:${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto">
<tr><td style="padding:0 4px 16px;font-family:${HEADING};font-size:20px;font-weight:800;letter-spacing:-0.02em;color:${C.black}">mooko<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${C.lime};margin-left:3px"></span></td></tr>
<tr><td style="background:${C.white};border:1px solid ${C.border};border-radius:16px;padding:28px 24px">
<h1 style="margin:0 0 16px;font-family:${HEADING};font-size:22px;line-height:1.3;letter-spacing:-0.01em;font-weight:700;color:${C.black}">${escapeHtml(content.title)}</h1>
${content.blocks.map(blockHtml).join("\n")}
</td></tr>
<tr><td style="padding:16px 4px 0;font-size:12px;line-height:1.5;color:${C.muted};text-align:center">${escapeHtml(content.footer)}<br>${content.unsubscribe ? `<a href="${escapeHtml(checkHref(content.unsubscribe.href))}" style="color:${C.muted};text-decoration:underline">${escapeHtml(content.unsubscribe.label)}</a><br>` : ""}Mooko · mooko.app</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`
  const text = [
    content.title,
    "",
    ...content.blocks.map(blockText).flatMap((t) => [t, ""]),
    "--",
    content.footer,
    ...(content.unsubscribe ? [`${content.unsubscribe.label}: ${content.unsubscribe.href}`] : []),
    "Mooko · mooko.app",
    "",
  ].join("\n")
  return { html, text }
}
