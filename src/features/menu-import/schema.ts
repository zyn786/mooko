import { z } from "zod"
import { MAX_VARIANTS } from "@/features/menu/schemas"
import { MENU_TAGS } from "@/features/menu/tags"

/**
 * Menu scan: shared (client + server) types. A "draft" is what the owner reviews after the AI read
 * the menu; only a validated draft is added. Prices stay strings in major units (as typed, like the
 * menu editor) until the server converts them to integer minor units: no floats anywhere.
 */

export const IMPORT_LIMITS = {
  maxFiles: 6,
  /** Vercel request bodies are capped at 4.5 MB, multipart overhead included. */
  maxTotalBytes: 4_000_000,
  maxPdfBytes: 3_500_000,
  /** The menu editor's own caps (per menu). */
  maxCategories: 50,
  maxItems: 500,
} as const

/** Same limits as the menu editor and the database checks. */
export const TEXT_LIMITS = { categoryName: 60, itemName: 80, description: 500, sizeLabel: 30 } as const

export const ITEM_FLAGS = [
  "missing_price",
  "unclear",
  "duplicate",
  "price_outlier",
  "sizes_trimmed",
  /** The same category on the live menu already has it (starts unticked: adding would repeat it). */
  "on_menu",
  /** Another category on the live menu has it. */
  "on_menu_elsewhere",
] as const
export type ItemFlag = (typeof ITEM_FLAGS)[number]

export const SUPPORTED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const
export type SupportedMediaType = (typeof SUPPORTED_MEDIA_TYPES)[number]

const priceText = z.string().trim().max(20)

export const draftItemSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(TEXT_LIMITS.itemName),
  description: z.string().max(TEXT_LIMITS.description),
  price: priceText,
  variants: z.array(z.object({ label: z.string().max(TEXT_LIMITS.sizeLabel), price: priceText })).max(MAX_VARIANTS),
  tags: z.array(z.enum(MENU_TAGS)).max(MENU_TAGS.length),
  /** Whether the owner wants this item added. */
  include: z.boolean(),
  flags: z.array(z.enum(ITEM_FLAGS)).max(ITEM_FLAGS.length),
  /** Why the AI was unsure, shown next to the item. */
  note: z.string().max(300).nullable(),
  /** Which scanned file it was read from (0 = first), to show the photo beside it. */
  page: z.number().int().min(0).optional(),
})

export const draftCategorySchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().max(TEXT_LIMITS.categoryName),
  items: z.array(draftItemSchema).max(IMPORT_LIMITS.maxItems),
})

export const draftMenuSchema = z.object({
  /** ISO code printed on the menu, if any (items always use the restaurant's currency). */
  currency: z.string().regex(/^[A-Z]{3}$/).nullable(),
  categories: z.array(draftCategorySchema).max(IMPORT_LIMITS.maxCategories),
  /** Menu-wide remarks printed on the menu, e.g. "Prices exclude GST". */
  notes: z.array(z.string().max(300)).max(10),
})

export type DraftItem = z.infer<typeof draftItemSchema>
export type DraftCategory = z.infer<typeof draftCategorySchema>
export type DraftMenu = z.infer<typeof draftMenuSchema>

/** A file the scan skipped, by its place in the upload. */
export type FailedFile = { file: number; reason: "unreadable" | "not_a_menu" }

export type ExtractionStats = { pages: number; failedPages: number; categories: number; items: number }

export type ScanResponse =
  | { ok: true; menu: DraftMenu; stats: ExtractionStats; warnings: string[]; failed: FailedFile[] }
  | { ok: false; error: string; message: string }

/** What the owner sends to add: ticked items only. Converted and checked again on the server. */
export const applyInputSchema = z.object({
  restaurantId: z.uuid(),
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Give every category a name.").max(TEXT_LIMITS.categoryName),
        items: z
          .array(
            z.object({
              name: z.string().trim().min(1, "Give every item a name.").max(TEXT_LIMITS.itemName),
              description: z.string().trim().max(TEXT_LIMITS.description),
              price: priceText,
              variants: z
                .array(z.object({ label: z.string().trim().min(1, "Name every size.").max(TEXT_LIMITS.sizeLabel), price: priceText }))
                .max(MAX_VARIANTS),
              tags: z.array(z.enum(MENU_TAGS)).max(MENU_TAGS.length),
            }),
          )
          .min(1)
          .max(IMPORT_LIMITS.maxItems),
      }),
    )
    .min(1, "Tick at least one item to add.")
    .max(IMPORT_LIMITS.maxCategories),
})
export type ApplyInput = z.infer<typeof applyInputSchema>
