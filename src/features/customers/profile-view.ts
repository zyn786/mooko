import { teaserText, type CardSnapshot } from "@/features/loyalty/card-snapshot"

/* What the guest profile (/me) says. Pure and client-safe. */

export type SetupStep = { key: "name" | "email" | "birthday" | "whatsapp"; label: string; done: boolean }

/** WhatsApp is a step only where a guest can confirm a number, or already has. */
export function setupSteps(
  c: { name: string | null; email: string | null; birthMonth: number | null; verifiedAt: string | null },
  whatsappReady: boolean,
): SetupStep[] {
  const steps: SetupStep[] = [
    { key: "name", label: "Name", done: !!c.name },
    { key: "email", label: "Email", done: !!c.email },
    { key: "birthday", label: "Birthday", done: c.birthMonth !== null },
  ]
  if (whatsappReady || c.verifiedAt) steps.push({ key: "whatsapp", label: "WhatsApp", done: !!c.verifiedAt })
  return steps
}

export type TipCard = {
  name: string
  /** Null while the card is paused. */
  offer: { stampsRequired: number; rewardLabel: string } | null
  birthdayPerk: string | null
  snapshot: CardSnapshot
}

/** What Mooko says, most useful first: a ready reward, the closest card, then what is worth adding. Never empty. */
export function profileTips(cards: TipCard[], { toVerify, hasBirthday }: { toVerify: boolean; hasBirthday: boolean }): string[] {
  const left = (c: TipCard) => (c.snapshot.rewards ? -1 : (c.offer?.stampsRequired ?? 0) - c.snapshot.stamps)
  const tips = cards
    .filter((c) => c.offer)
    .sort((a, b) => left(a) - left(b))
    .slice(0, 3)
    .map((c) => `${teaserText(c.offer!, c.snapshot).title.replace(/!$/, "")} at ${c.name}`)
  if (toVerify && cards.length) tips.push("Confirm WhatsApp to keep your stamps if you change phones")
  const treat = hasBirthday ? undefined : cards.find((c) => c.birthdayPerk)
  if (treat) tips.push(`Add your birthday. ${treat.name} has a birthday treat: ${treat.birthdayPerk}`)
  return tips.length ? tips : ["Ask for a stamp card on your next café visit"]
}
