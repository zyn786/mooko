import { CheckIcon, ExternalLinkIcon, LockIcon, LockOpenIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HoursList } from "@/features/public-page/components/open-status"
import { hasAnyHours } from "@/features/public-page/hours-core"
import { parseOpeningHours } from "@/features/public-page/hours"
import { parseSections, SECTION_KEYS, SECTION_LABELS, SOCIAL_LABELS, type SocialPlatform } from "@/features/public-page/schemas"
import { getAdminRestaurantProfile } from "@/features/super-admin/queries"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatPhoneForDisplay } from "@/lib/phone"

export type ProfileFields = {
  id: string
  name: string
  description: string | null
  phone: string | null
  email: string | null
  website: string | null
  address: string | null
  city: string | null
  timezone: string
  logo_url: string | null
  cover_url: string | null
  google_maps_url: string | null
  google_review_url: string | null
  opening_hours: unknown
  section_visibility: unknown
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium break-words">{children ?? <span className="font-normal text-muted-foreground">Not added</span>}</dd>
    </div>
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all underline-offset-4 hover:underline">
      {children}
      <ExternalLinkIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
    </a>
  )
}

/** What the guest page is built from, read-only. The Wi-Fi password is never loaded. */
export async function ProfileTab({ r }: { r: ProfileFields }) {
  const { socials, wifi } = await getAdminRestaurantProfile(r.id)
  const hours = parseOpeningHours(r.opening_hours)
  const sections = parseSections(r.section_visibility)

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="overflow-hidden pt-0">
          <div className="relative h-32 bg-muted sm:h-40">
            {r.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
              <img src={cldUrl(r.cover_url, { width: 1200, height: 400 })} alt="" className="size-full object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-sm text-muted-foreground">No cover photo</span>
            )}
            {r.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
              <img
                src={cldUrl(r.logo_url, { width: 128, height: 128 })}
                alt=""
                className="absolute bottom-3 left-4 size-16 rounded-2xl border-2 border-white bg-white object-cover"
              />
            ) : null}
          </div>
          <CardContent>
            <dl className="divide-y">
              <Field label="Description">{r.description}</Field>
              <Field label="Phone">
                {r.phone ? (
                  <a href={`tel:${r.phone}`} className="underline-offset-4 hover:underline">
                    {formatPhoneForDisplay(r.phone)}
                  </a>
                ) : null}
              </Field>
              <Field label="Email">
                {r.email ? (
                  <a href={`mailto:${r.email}`} className="break-all underline-offset-4 hover:underline">
                    {r.email}
                  </a>
                ) : null}
              </Field>
              <Field label="Website">{r.website ? <ExternalLink href={r.website}>{r.website}</ExternalLink> : null}</Field>
              <Field label="Address">{[r.address, r.city].filter(Boolean).join(", ") || null}</Field>
              <Field label="Google Maps">
                {r.google_maps_url ? <ExternalLink href={r.google_maps_url}>Open in Maps</ExternalLink> : null}
              </Field>
              <Field label="Google reviews">
                {r.google_review_url ? <ExternalLink href={r.google_review_url}>Review page</ExternalLink> : null}
              </Field>
              <Field label="Time zone">{r.timezone}</Field>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Page sections</CardTitle>
            <CardDescription>What guests see on the public page (switched by the owner).</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {SECTION_KEYS.map((key) => (
                <li key={key} className="flex items-center gap-2.5 rounded-xl bg-muted/50 px-3 py-2.5 text-sm">
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full",
                      sections[key] ? "bg-brand-lime" : "bg-white ring-1 ring-black/10",
                    )}
                  >
                    {sections[key] ? <CheckIcon className="size-3" aria-hidden /> : <XIcon className="size-3 text-muted-foreground" aria-hidden />}
                  </span>
                  <span className={sections[key] ? "font-medium" : "text-muted-foreground"}>
                    {SECTION_LABELS[key].label}
                    <span className="sr-only">{sections[key] ? ": shown" : ": hidden"}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Opening hours</CardTitle>
          </CardHeader>
          <CardContent>
            {hasAnyHours(hours) ? (
              <HoursList hours={hours} timeZone={r.timezone} />
            ) : (
              <p className="text-sm text-muted-foreground">No hours set.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Wi-Fi</CardTitle>
            <CardDescription>Passwords are encrypted and never shown here.</CardDescription>
          </CardHeader>
          <CardContent>
            {wifi.length ? (
              <ul className="space-y-2 text-sm">
                {wifi.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
                    {w.hasPassword ? (
                      <LockIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <LockOpenIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{w.ssid}</span>
                      <span className="block text-xs text-muted-foreground">
                        {w.hasPassword ? w.security : "Open network"}
                        {w.branch ? ` · ${w.branch}` : ""}
                      </span>
                    </span>
                    {!w.isVisible ? <span className="text-xs text-muted-foreground">Hidden</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No Wi-Fi added.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Social links</CardTitle>
          </CardHeader>
          <CardContent>
            {socials.length ? (
              <ul className="space-y-2 text-sm">
                {socials.map((s) => (
                  <li key={s.platform} className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">{SOCIAL_LABELS[s.platform as SocialPlatform] ?? s.platform}</span>
                    <ExternalLink href={s.url}>Open</ExternalLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No social links.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
