// Zod-free: imported by the guest feedback form, so the public page doesn't ship Zod.
export const NAME_REQUIRED_MESSAGE = "Enter your name."
export const PHONE_REQUIRED_MESSAGE = "Enter your phone number so the restaurant can reach you."

/** "What stood out" chips. Values are stored; must match the DB check on feedback.highlights. */
export const FEEDBACK_HIGHLIGHTS = [
  { value: "food", label: "Food" },
  { value: "service", label: "Service" },
  { value: "vibe", label: "Vibe" },
  { value: "space", label: "Space" },
] as const
export type FeedbackHighlight = (typeof FEEDBACK_HIGHLIGHTS)[number]["value"]
export const HIGHLIGHT_LABEL = Object.fromEntries(FEEDBACK_HIGHLIGHTS.map((h) => [h.value, h.label])) as Record<
  FeedbackHighlight,
  string
>

/** Rating words shown in the "4 / 5 · Really good" badge. Index 0 = one star. */
export const RATING_WORDS = ["Needs attention", "Could be better", "Good", "Really good", "Loved it!"] as const
