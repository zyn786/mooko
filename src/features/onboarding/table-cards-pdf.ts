/**
 * Table cards as a print-ready PDF: one A6 page per table. The artwork (café name and captions) is one
 * picture shared by every page; the code and the table name are drawn as shapes and text, so they stay
 * sharp at any size. Written by hand because a PDF library would be larger than this whole page.
 */

const MM = 72 / 25.4
const PAGE = { w: 105 * MM, h: 148 * MM }
/** Placed from the top of the card, in millimetres. */
const QR = { size: 72 * MM, left: 16.5 * MM, top: 47 * MM }
const LABEL = { size: 16, baseline: 42 * MM }

export type CardArt = { jpeg: Uint8Array; width: number; height: number }
/** `qr`: rows of squares, true = dark. */
export type TableCard = { label: string; qr: boolean[][] }

const num = (n: number) => String(Number(n.toFixed(2)))

/** The library's flat list of squares as rows. */
export function qrModules({ size, data }: { size: number; data: ArrayLike<number | boolean> }): boolean[][] {
  return Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => Boolean(data[r * size + c])))
}

/** Helvetica Bold widths (per 1000) of what a table label is made of; anything else counts as a digit. */
const WIDTHS: Record<string, number> = { T: 611, a: 556, b: 611, l: 278, e: 556, " ": 278 }
const widthOf = (text: string) => [...text].reduce((n, ch) => n + (WIDTHS[ch] ?? 556), 0) / 1000

function qrPath(qr: boolean[][]): string {
  const square = QR.size / qr.length
  const out: string[] = []
  qr.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue
      let run = 1
      while (row[c + run]) run++
      // A hair taller than its row: no light lines between rows on screens.
      const h = square + 0.05
      out.push(`${num(QR.left + c * square)} ${num(PAGE.h - QR.top - r * square - h)} ${num(run * square)} ${num(h)} re`)
      c += run
    }
  })
  return out.join("\n")
}

function pageContent({ label, qr }: TableCard): string {
  const x = (PAGE.w - widthOf(label) * LABEL.size) / 2
  return [
    "q",
    `${num(PAGE.w)} 0 0 ${num(PAGE.h)} 0 0 cm`,
    "/Art Do",
    "Q",
    "0.067 g",
    `BT /F1 ${LABEL.size} Tf ${num(x)} ${num(PAGE.h - LABEL.baseline)} Td (${label.replace(/[\\()]/g, "\\$&")}) Tj ET`,
    qrPath(qr),
    "f",
  ].join("\n")
}

/** One character per byte, so lengths and offsets count bytes. */
function binary(bytes: Uint8Array): string {
  let out = ""
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return out
}

const stream = (dict: string, body: string) => `<< ${dict} /Length ${body.length} >>\nstream\n${body}\nendstream`

export function buildCardsPdf(art: CardArt, cards: TableCard[]): Uint8Array<ArrayBuffer> {
  const pageId = (i: number) => 5 + i * 2
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${cards.length} /Kids [${cards.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    stream(
      `/Type /XObject /Subtype /Image /Width ${art.width} /Height ${art.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
      binary(art.jpeg),
    ),
    ...cards.flatMap((card, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(PAGE.w)} ${num(PAGE.h)}] /Resources << /Font << /F1 3 0 R >> /XObject << /Art 4 0 R >> >> /Contents ${pageId(i) + 1} 0 R >>`,
      stream("", pageContent(card)),
    ]),
  ]

  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"
  const offsets = objects.map((body, i) => {
    const at = out.length
    out += `${i + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  out += offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Uint8Array.from(out, (ch) => ch.charCodeAt(0))
}
