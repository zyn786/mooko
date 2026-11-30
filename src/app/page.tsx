import Link from "next/link"
import { MenuSquareIcon, MessageSquareHeartIcon, NfcIcon, StarIcon, WifiIcon } from "lucide-react"
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header"
import { Button } from "@/components/ui/button"

const features = [
  { icon: MenuSquareIcon, title: "Digital menu", body: "Beautiful, always up-to-date menus with photos and prices." },
  { icon: WifiIcon, title: "Wi-Fi in one tap", body: "Guests connect without asking staff for the password." },
  { icon: StarIcon, title: "More Google reviews", body: "Send happy guests straight to your Google review page." },
  {
    icon: MessageSquareHeartIcon,
    title: "Private feedback",
    body: "Hear what to improve before it becomes a public review.",
  },
]

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="safe-px">
        <section className="mx-auto max-w-6xl py-14 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-lime px-3 py-1 text-sm font-medium">
            <NfcIcon className="size-4" aria-hidden />
            QR + NFC for cafés and restaurants
          </p>
          <h1 className="mt-6 max-w-3xl text-4xl leading-[1.05] font-extrabold sm:text-6xl">
            One tap. Everything connected.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Mooko gives your restaurant one beautiful profile — menu, Wi-Fi, reviews and feedback —
            behind a single QR code or NFC tap. No app download.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href="/contact">Get Mooko for your restaurant</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 bg-white px-6 text-base">
              <Link href="/login">Restaurant sign in</Link>
            </Button>
          </div>
        </section>

        <section aria-label="Features" className="mx-auto max-w-6xl pb-20">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-2xl border bg-white p-6">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-black text-brand-lime">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h2 className="mt-4 text-lg font-bold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
