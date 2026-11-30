import "server-only"
import QRCode from "qrcode"

const OPTIONS = {
  errorCorrectionLevel: "M" as const, // survives small scratches/stickers on printed stands
  margin: 2,
  color: { dark: "#111111", light: "#ffffff" },
}

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { ...OPTIONS, type: "svg" })
}

/** Print-quality PNG (1024 px). */
export function qrPng(text: string, width = 1024): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...OPTIONS, type: "png", width })
}

export async function qrSvgDataUrl(text: string): Promise<string> {
  return `data:image/svg+xml;base64,${Buffer.from(await qrSvg(text)).toString("base64")}`
}
