// Zod-free: imported by the guest feedback form, so the public page doesn't ship Zod.
export const PHONE_MESSAGE = "Enter a full mobile number, like 0300 1234567."

/** The rating slider, from 1 to 5 stars. */
export const RATING_LABELS = ["Bad", "Poor", "Okay", "Good", "Great"] as const

/**
 * What a guest can tick under the rating. The label is what the owner reads next to the stars, so it
 * stays neutral. Values are stored; must match the DB check on feedback.highlights.
 */
export const HIGHLIGHT_LABEL = {
  food: "Food",
  drink: "Drinks",
  service: "Service",
  speed: "Quick service",
  vibe: "Vibe",
  /** No longer offered; older feedback has it. */
  space: "Space",
  wifi: "Wi-Fi",
  price: "Price",
  long_wait: "Long wait",
  wrong_order: "Wrong order",
  cleanliness: "Not clean",
  noise: "Too noisy",
} as const
export type FeedbackHighlight = keyof typeof HIGHLIGHT_LABEL
export const FEEDBACK_HIGHLIGHTS = Object.keys(HIGHLIGHT_LABEL) as FeedbackHighlight[]

export type FeedbackSide = "low" | "high"
export const feedbackSide = (rating: number): FeedbackSide => (rating <= 3 ? "low" : "high")

/** Two sets of quick answers, so most guests never need to type. */
export const FEEDBACK_TOPICS: Record<FeedbackSide, { question: string; topics: [FeedbackHighlight, string][] }> = {
  low: {
    question: "What went wrong?",
    topics: [
      ["long_wait", "Long wait"],
      ["wrong_order", "Wrong order"],
      ["drink", "Drink wasn’t right"],
      ["food", "Food wasn’t right"],
      ["service", "Staff"],
      ["cleanliness", "Not clean"],
      ["noise", "Too noisy"],
      ["wifi", "Wi-Fi"],
      ["price", "Price"],
    ],
  },
  high: {
    question: "What did you like?",
    topics: [
      ["drink", "Drinks"],
      ["food", "Food"],
      ["service", "Friendly staff"],
      ["speed", "Quick service"],
      ["vibe", "Atmosphere"],
      ["wifi", "Wi-Fi"],
      ["price", "Good value"],
    ],
  },
}
