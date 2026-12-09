import { GlobeIcon, MailIcon, PhoneIcon } from "lucide-react"
import { cn } from "cn"

export type Contact = { kind: "phone" | "email" | "website"; href: string; label: string; value: string }

const CONTACT_ICON = {
  phone: <PhoneIcon className="size-4" aria-hidden />,
  email: <MailIcon className="size-4" aria-hidden />,
  website: <GlobeIcon className="size-4" aria-hidden />,
}

/**
 * Phone / email / website cards. Phones: one per row so numbers and addresses read in full.
 * From 640px: 2-up, an odd last card spans the row.
 */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  return (
    <ul className={cn("grid gap-2", contacts.length > 1 && "sm:grid-cols-2")}>
      {contacts.map((c, i) => (
        <li key={c.kind} className={cn(contacts.length % 2 === 1 && i === contacts.length - 1 && "sm:col-span-2")}>
          <a
            href={c.href}
            data-track="contact_click"
            {...(c.href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="pressable flex min-h-14 items-center gap-2.5 rounded-2xl border bg-muted/50 p-2.5 hover:bg-muted"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
              {CONTACT_ICON[c.kind]}
            </span>
            <span className="min-w-0">
              <span className="block text-base font-semibold sm:text-sm">{c.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{c.value}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
