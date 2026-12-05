import { ImageResponse } from "next/og"

export const alt = "Mooko — One tap. Everything connected."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

/** Default share image (WhatsApp, Instagram, X, Facebook) for any page without its own. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#111111",
        color: "#FFFFFF",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: 18, background: "#C7F36B" }} />
        <div style={{ fontSize: 48, fontWeight: 800, letterSpacing: -1 }}>Mooko</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>One tap. Everything connected.</div>
        <div style={{ fontSize: 32, color: "#C7F36B" }}>Menu, Wi-Fi, reviews and feedback behind one QR code.</div>
      </div>
    </div>,
    size,
  )
}
