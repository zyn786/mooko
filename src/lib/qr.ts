import "server-only"
import QRCode from "qrcode"

const OPTIONS = {
  errorCorrectionLevel: "M" as const, // survives small scratches/stickers on printed stands
  margin: 2,
  color: { dark: "#111111", light: "#ffffff" },
}

/** `margin` is the quiet zone in modules (the spec's recommended minimum is 4). */
export function qrSvg(text: string, { margin = OPTIONS.margin }: { margin?: number } = {}): Promise<string> {
  return QRCode.toString(text, { ...OPTIONS, margin, type: "svg" })
}

/** Print-quality PNG (1024 px). */
export function qrPng(text: string, width = 1024): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...OPTIONS, type: "png", width })
}

export async function qrSvgDataUrl(text: string, options: { margin?: number } = {}): Promise<string> {
  return `data:image/svg+xml;base64,${Buffer.from(await qrSvg(text, options)).toString("base64")}`
}
