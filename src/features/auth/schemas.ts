import { z } from "zod"

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long.")
  .pipe(z.email("Enter a valid email address."))
  // Reserved, undeliverable domain (counter staff accounts use @staff.mooko.invalid): never sign in
  // or invite with it.
  .refine((v) => !v.endsWith(".invalid"), "Enter a valid email address.")

export const requestCodeSchema = z.object({
  email: emailSchema,
  next: z.string().max(512).optional(),
})

/** Supabase email OTPs are 6–10 digits depending on project settings. */
export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6,10}$/, "Enter the code from your email.")

export const verifyCodeSchema = z.object({
  code: otpCodeSchema,
})
