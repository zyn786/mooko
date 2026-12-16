import { drainAfterResponse } from "@/lib/engines/events"
import { registerAllHandlers } from "@/lib/engines/handlers"
import { isCustomersEnabled, handleWhatsAppWebhook, verifyWhatsAppSubscription } from "@/lib/engines/identity"

/**
 * Meta WhatsApp Cloud API webhook (V2 customers): inbound verification codes only. No reply is
 * ever sent. 404 while V2_CUSTOMERS is off or WhatsApp isn't configured.
 */

const notFound = () => new Response("Not found", { status: 404 })

export async function GET(request: Request) {
  if (!isCustomersEnabled()) return notFound()
  const challenge = verifyWhatsAppSubscription(new URL(request.url).searchParams)
  return challenge === null
    ? new Response("Forbidden", { status: 403 })
    : new Response(challenge, { status: 200, headers: { "content-type": "text/plain" } })
}

export async function POST(request: Request) {
  if (!isCustomersEnabled()) return notFound()
  const length = Number(request.headers.get("content-length") ?? 0)
  if (length > 256 * 1024) return new Response("Too large", { status: 413 })
  const rawBody = await request.text()
  if (rawBody.length > 256 * 1024) return new Response("Too large", { status: 413 })
  try {
    const status = await handleWhatsAppWebhook(rawBody, request.headers.get("x-hub-signature-256"))
    if (status === 200) {
      // customer.verified / customer.merged reach loyalty now rather than on the next tick.
      registerAllHandlers()
      drainAfterResponse()
    }
    return new Response(null, { status })
  } catch (error) {
    console.error("[whatsapp] webhook failed", error instanceof Error ? error.message : error)
    return new Response(null, { status: 500 })
  }
}
