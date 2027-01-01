"use server"

import { z } from "zod"
import { optionalServerEnv } from "@/config/server-env"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { AiError, askJson } from "@/lib/ai/deepseek"
import { guestLimit } from "@/lib/security/guest-limit"
import { rateLimit } from "@/lib/security/rate-limit"
import { isAiPicksEnabled } from "./ai-enabled"
import { picksPrompt, readPicks, WISH_MAX, type AiPick } from "./ai-picks"
import { isExtra } from "./dish-facts"
import { getPublicMenu } from "./queries"

const schema = z.object({ slug: z.string().min(1).max(80), wish: z.string().trim().min(2).max(WISH_MAX) })
const DAY = 24 * 60 * 60

export type AiPicksResult = { ok: true; picks: AiPick[] } | { ok: false; error: string }

/**
 * Public: a guest's wish in their own words → dishes from this café's live menu. The wish goes to
 * DeepSeek with the public menu and nothing about the guest; Mooko doesn't store or log it. Every
 * question costs money, so there are limits per guest, per address and per café a day.
 */
export async function askAiPicks(input: unknown): Promise<AiPicksResult> {
  const apiKey = optionalServerEnv("DEEPSEEK_API_KEY")
  if (!isAiPicksEnabled() || !apiKey) return { ok: false, error: "This isn’t available right now. Pick one below instead." }
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Tell me in a few words what you feel like." }

  const state = await getPublicRestaurant(parsed.data.slug.toLowerCase())
  if (state.kind !== "active" || !state.restaurant.sections.menu) return { ok: false, error: "This menu isn’t available right now." }
  const { id } = state.restaurant

  const allowed =
    (await guestLimit("ai-picks", id, { perGuest: 20, perAddress: 150 })) && (await rateLimit(`ai-picks:${id}`, 500, DAY))
  if (!allowed) return { ok: false, error: "That’s a lot of questions. Pick one below instead." }

  const menu = await getPublicMenu(id)
  const dishes = menu.categories.flatMap((c) =>
    c.items.filter((i) => i.isAvailable && !isExtra(i.name, c.name)).map((i) => ({ ...i, category: c.name })),
  )
  if (!dishes.length) return { ok: true, picks: [] }
  try {
    const raw = await askJson({
      apiKey,
      system: picksPrompt(dishes, dishes[0]!.currency),
      content: parsed.data.wish,
      maxTokens: 500,
      signal: AbortSignal.timeout(12_000),
      retryDelayMs: 300,
    })
    return { ok: true, picks: readPicks(raw, dishes) }
  } catch (error) {
    if (!(error instanceof AiError)) throw error
    console.error("[ai-picks]", error.kind, error.message)
    return { ok: false, error: "I couldn’t think of anything just now. Try again, or pick one below." }
  }
}
