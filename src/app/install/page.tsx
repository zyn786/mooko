import { HouseIcon, InfoIcon, MaximizeIcon, ZapIcon } from "lucide-react"
import { cn } from "cn"
import { CARD, MarketingShell, PageIntro } from "@/components/marketing/blocks"
import { InstallGuide } from "./install-guide"

export { installMetadata as metadata } from "@/lib/seo/pages"

const BENEFITS = [
  { icon: MaximizeIcon, title: "Full screen", text: "Opens like an app, without the browser bars." },
  { icon: HouseIcon, title: "One tap away", text: "Sits on your home screen next to your other apps." },
  { icon: ZapIcon, title: "No app store", text: "Nothing to download from a store, and it updates itself." },
]

export default function InstallPage() {
  return (
    <MarketingShell>
      <PageIntro eyebrow="Install the app" title="Mooko on your home screen.">
        Open Mooko like an app, straight from your phone. It takes less than a minute.
      </PageIntro>

      <section aria-label="How to install" className="ed-wrap pb-16 lg:pb-20">
        <div className="mx-auto max-w-3xl">
          <InstallGuide />
        </div>
      </section>

      <section aria-labelledby="why-install-title" className="ed-sec ed-white">
        <div className="ed-wrap">
          <p className="ed-label">Why install it</p>
          <h2 id="why-install-title" className="ed-h2">
            Faster to open, nothing to download.
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className={cn("p-6", CARD)}>
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-black text-brand-lime" aria-hidden>
                  <Icon className="size-5" />
                </span>
                <p className="mt-5 font-heading text-xl font-extrabold tracking-[-0.02em]">{title}</p>
                <p className="mt-1.5 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex gap-3 rounded-[22px] bg-[#f3f8e4] p-5 text-[15px] text-[#33401a] sm:p-6">
            <InfoIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="space-y-2">
              <p>
                Installing is optional. Mooko works the same in any browser, and guests never need to install anything to see a
                restaurant&apos;s page.
              </p>
              <p>
                Installed Mooko still needs an internet connection to load menus and save changes. You&apos;ll be told when
                you&apos;re offline, and nothing is sent until you&apos;re back online.
              </p>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
