import Link from "next/link"
import { tableOrderUrl } from "@/features/orders/table-url"
import { listTables } from "@/lib/engines/order"
import { BranchTables } from "./tables-manager"

/**
 * V2 table orders (M8): each table gets its own tag (QR code or NFC sticker) for ordering. Lives on
 * QR & NFC → Tables (UX audit Step 14; was /dashboard/orders/tables). Callers check V2_ORDERS.
 */
export async function TablesSection({ restaurantId }: { restaurantId: string }) {
  const overview = await listTables(restaurantId)
  if (!overview) return null
  const full = overview.limit !== null && overview.used >= overview.limit

  return (
    <section id="tables" aria-labelledby="tables-heading" className="scroll-mt-20 space-y-4">
      <div>
        <h2 id="tables-heading" className="font-heading text-lg font-bold max-sm:text-xl">
          Table ordering tags
        </h2>
        <p className="text-sm text-muted-foreground">
          Each table has its own tag. Guests scan it to order; the order shows the table&apos;s name.{" "}
          {overview.limit === null
            ? `${overview.used} in use.`
            : `${overview.used} of ${overview.limit} in use on your plan (switched-off tables don't count).`}
        </p>
      </div>
      {full ? (
        <p role="status" className="rounded-2xl bg-brand-lime p-4 text-sm font-medium text-brand-black">
          You&apos;ve reached your plan&apos;s table limit. Switch a table off, or{" "}
          <Link href="/dashboard/settings/billing" className="underline underline-offset-4">
            change your plan
          </Link>
          .
        </p>
      ) : null}
      <div className="space-y-10">
        {overview.branches.map((b) => (
          <BranchTables
            key={b.id}
            restaurantId={restaurantId}
            branchId={b.id}
            branchName={b.name}
            full={full}
            tables={overview.tables.filter((t) => t.branchId === b.id).map((t) => ({ ...t, url: tableOrderUrl(t.tagCode) }))}
          />
        ))}
      </div>
    </section>
  )
}
