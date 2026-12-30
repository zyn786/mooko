import "server-only"
import { cookies } from "next/headers"
import { sessionCookieOptions } from "@/lib/supabase/options"
import { rateLimit } from "./rate-limit"
import { getClientIp, hashIdentifier } from "./request"

const GUEST_COOKIE = "mooko_guest"
const HOUR = 60 * 60
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/**
 * This browser's random key for the limits below; set on first use, gone after an hour. Used for
 * nothing else: visit counts stay cookie-free (`visitorSessionHash`).
 */
async function guestKey(): Promise<string> {
  const jar = await cookies()
  const known = jar.get(GUEST_COOKIE)?.value
  if (known && UUID.test(known)) return hashIdentifier(known)
  const id = crypto.randomUUID()
  jar.set(GUEST_COOKIE, id, {
    httpOnly: true,
    secure: sessionCookieOptions.secure,
    sameSite: "lax",
    path: "/",
    maxAge: HOUR,
  })
  return hashIdentifier(id)
}

/**
 * Hourly limits for a guest action at one restaurant. Guests on a café's Wi-Fi (and many on Pakistani
 * mobile carriers) share one address, often with the same phone model, so each browser has its own
 * limit. A script can drop the cookie, so the address has a higher limit of its own. The browser is
 * checked first: a blocked one doesn't use up the address's share.
 */
export async function guestLimit(
  action: string,
  restaurantId: string,
  { perGuest, perAddress }: { perGuest: number; perAddress: number },
): Promise<boolean> {
  const guest = await guestKey()
  const address = hashIdentifier(await getClientIp())
  return (
    (await rateLimit(`${action}:${guest}:${restaurantId}`, perGuest, HOUR)) &&
    (await rateLimit(`${action}-ip:${address}:${restaurantId}`, perAddress, HOUR))
  )
}
