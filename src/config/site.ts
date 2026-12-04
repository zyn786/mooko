/** Public Mooko support channels (shown on the website). */
export const SUPPORT_EMAIL = "support@mooko.app"
/** E.164. WhatsApp support (owner-provided 2026-12-01). */
export const SUPPORT_WHATSAPP = "+923249294234"
export const SUPPORT_WHATSAPP_DISPLAY = "+92 324 9294234"
export const SUPPORT_WHATSAPP_URL = `https://wa.me/${SUPPORT_WHATSAPP.replace(/^\+/, "")}?text=${encodeURIComponent(
  "Hi Mooko, I have a question about my restaurant.",
)}`
