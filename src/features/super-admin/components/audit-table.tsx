import Link from "next/link"
import type { AuditRow } from "../queries"

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

function describeMeta(meta: AuditRow["metadata"]): string {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return ""
  const m = meta as Record<string, unknown>
  if (m.from && m.to) return `${m.from} → ${m.to}${m.reason ? ` (${m.reason})` : ""}`
  if (Array.isArray(m.changed)) return `changed: ${m.changed.join(", ")}`
  if (m.role) return `role: ${m.role}`
  if (m.slug) return `/${m.slug}`
  return ""
}

/** Read-only audit trail. Values are rendered as text (never HTML). */
export function AuditTable({ rows, showRestaurant = true }: { rows: AuditRow[]; showRestaurant?: boolean }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No audit events.</p>
  return (
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">When (PKT)</th>
            <th scope="col" className="px-3 py-2 font-medium">Action</th>
            <th scope="col" className="px-3 py-2 font-medium">By</th>
            {showRestaurant ? <th scope="col" className="px-3 py-2 font-medium">Restaurant</th> : null}
            <th scope="col" className="px-4 py-2 font-medium">Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">
                <time dateTime={r.createdAt}>{fmt.format(new Date(r.createdAt))}</time>
              </td>
              <td className="px-3 py-2 font-mono text-xs">{r.action}</td>
              <td className="px-3 py-2 break-all">
                {r.actorEmail ?? <span className="text-muted-foreground">system</span>}
                {r.actorRole === "super_admin" ? <span className="ml-1 text-xs text-muted-foreground">(admin)</span> : null}
              </td>
              {showRestaurant ? (
                <td className="px-3 py-2">
                  {r.restaurantId && r.restaurantName ? (
                    <Link href={`/super-admin/restaurants/${r.restaurantId}`} className="underline-offset-4 hover:underline">
                      {r.restaurantName}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              ) : null}
              <td className="px-4 py-2 text-muted-foreground">{describeMeta(r.metadata)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
