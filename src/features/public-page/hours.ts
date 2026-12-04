import { z } from "zod"
import { DAYS, type DayKey, type OpeningHours } from "./hours-core"

// Server/validation side. Client components import ./hours-core directly (no Zod).
export * from "./hours-core"

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour).")
const interval = z.tuple([time, time]).refine(([a, b]) => a !== b, "Opening and closing time can't be equal.")

/** Validates restaurants.opening_hours; see OpeningHours in ./hours-core for the shape. */
export const openingHoursSchema = z
  .object(
    Object.fromEntries(DAYS.map((d) => [d, z.array(interval).max(3).optional()])) as Record<
      DayKey,
      z.ZodOptional<z.ZodArray<typeof interval>>
    >,
  )
  .strict()

export function parseOpeningHours(value: unknown): OpeningHours {
  const parsed = openingHoursSchema.safeParse(value)
  return parsed.success ? parsed.data : {}
}
