import { DownloadIcon, NfcIcon, QrCodeIcon } from "lucide-react"
import { cn } from "cn"
import { getAdminRestaurantCodes } from "@/features/super-admin/queries"

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

function Status({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
        active ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground",
      )}
    >
      {active ? "Active" : "Paused"}
    </span>
  )
}

/** Every QR code and NFC tag with lifetime scans; print files download through the same route owners use. */
export async function CodesTab({ restaurantId }: { restaurantId: string }) {
  const codes = await getAdminRestaurantCodes(restaurantId)
  if (!codes.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white px-4 py-12 text-center">
        <QrCodeIcon className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">No QR codes or NFC tags yet.</p>
      </div>
    )
  }

  const downloads = (id: string, label: string) => (
    <span className="flex gap-1">
      {(["svg", "png"] as const).map((f) => (
        <a
          key={f}
          href={`/api/qr/${id}?format=${f}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-semibold uppercase hover:bg-muted"
          aria-label={`Download ${label} as ${f.toUpperCase()}`}
        >
          <DownloadIcon className="size-3.5" aria-hidden />
          {f}
        </a>
      ))}
    </span>
  )

  return (
    <>
      {/* Phones: cards. Tablets and up: a table. */}
      <ul className="space-y-2 md:hidden">
        {codes.map((c) => (
          <li key={c.id} className="rounded-2xl border bg-white p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                {c.kind === "nfc" ? <NfcIcon className="size-5" aria-hidden /> : <QrCodeIcon className="size-5" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {c.kind.toUpperCase()}
                  {c.branch ? ` · ${c.branch}` : ""} · {c.scans.toLocaleString("en-PK")} scans
                </span>
              </span>
              <Status active={c.isActive} />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Last scan {c.lastScannedAt ? dayFmt.format(new Date(c.lastScannedAt)) : "never"}</span>
              {c.kind === "qr" ? downloads(c.id, c.label) : null}
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-2xl border bg-white md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Code</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Branch</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Scans</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Last scan</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span className="sr-only">Download</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c.id} className="border-t">
                <th scope="row" className="px-4 py-2 text-left font-medium">
                  <span className="flex items-center gap-2">
                    {c.kind === "nfc" ? (
                      <NfcIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <QrCodeIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="min-w-0 truncate">{c.label}</span>
                    <span className="sr-only">({c.kind})</span>
                  </span>
                </th>
                <td className="px-3 py-2 text-muted-foreground">{c.branch ?? "—"}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{c.scans.toLocaleString("en-PK")}</td>
                <td className="px-3 py-2 text-muted-foreground">
                  {c.lastScannedAt ? dayFmt.format(new Date(c.lastScannedAt)) : "Never"}
                </td>
                <td className="px-3 py-2">
                  <Status active={c.isActive} />
                </td>
                <td className="px-4 py-1 text-right">{c.kind === "qr" ? downloads(c.id, c.label) : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
