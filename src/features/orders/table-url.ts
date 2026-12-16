import "server-only"
import { appUrl } from "@/config/env"

/** The address a table's QR code or NFC sticker opens (V2, M8). */
export const tableOrderUrl = (tag: string) => `${appUrl}/o/${tag}`
