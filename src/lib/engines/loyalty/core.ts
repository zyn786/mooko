import { createHash, randomInt } from "node:crypto"
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/loyalty-code"

export { parseCounterCode, qrPayload } from "@/lib/loyalty-code"

export function newCounterCode(): string {
  let code = ""
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return code
}

export function hashCounterCode(code: string): string {
  return createHash("sha256").update(`counter:${code.toUpperCase()}`).digest("hex")
}

export type StampTemplate = "visit" | "buy_x"
export type Offer = { template: StampTemplate; stampsRequired: number; rewardLabel: string; itemLabel: string | null }

/** The one line owners preview and guests read, e.g. "After 8 visits: Free coffee". */
export function offerHeadline(offer: Offer): string {
  return offer.template === "buy_x" && offer.itemLabel
    ? `Buy ${offer.stampsRequired} ${offer.itemLabel}, get ${offer.rewardLabel}`
    : `After ${offer.stampsRequired} visits: ${offer.rewardLabel}`
}

export type StampBlock = "paused" | "branch" | "cooldown" | "daily_cap" | "code_used" | "closed"

export const STAMP_BLOCK_MESSAGES: Record<StampBlock, string> = {
  paused: "The loyalty card is paused, so no stamps can be added.",
  branch: "This card doesn't collect stamps at this branch.",
  cooldown: "This card got a stamp a short while ago. Try again later.",
  daily_cap: "This card has had today's stamps already.",
  code_used: "This code was already used for a stamp. Ask the guest to show their card again.",
  closed: "This card is no longer active.",
}

/** RPC error codes → what staff or owners read. */
export const LOYALTY_ERRORS: Record<string, { error: string; field?: string }> = {
  ...Object.fromEntries(Object.entries(STAMP_BLOCK_MESSAGES).map(([k, v]) => [k, { error: v }])),
  code_invalid: { error: "That code isn't valid or has expired. Ask the guest to open their card again." },
  not_verified: { error: "The guest must confirm their WhatsApp number in Mooko before using a reward." },
  reward_unavailable: { error: "This reward was already used or has expired." },
  not_authorized: { error: "You don't have permission to do that." },
  invalid_branch: { error: "Choose a branch of this restaurant.", field: "branch" },
  program_inactive: { error: "This restaurant has no active loyalty card right now." },
  rate_limited: { error: "Too many scans. Please wait a minute." },
  not_found: { error: "Not found. It may have been removed." },
}
