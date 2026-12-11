import type { Metadata } from "next"
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header"
import { InstallButton } from "./install-button"

export const metadata: Metadata = {
  title: "Install Mooko",
  description: "Add Mooko to your phone's home screen on iPhone or Android. No app store needed.",
  alternates: { canonical: "/install" },
}

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <section aria-label={title} className="rounded-2xl border bg-white p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  )
}

export default function InstallPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="safe-px">
        <div className="mx-auto max-w-2xl space-y-6 py-12">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">Install Mooko</h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Mooko works in any browser. Installing it is optional — it adds an icon to your home screen and opens full-screen
              like an app. Guests never need to install anything to see a restaurant&apos;s page.
            </p>
          </div>
          <InstallButton />
          <Steps
            title="iPhone and iPad (Safari)"
            steps={[
              "Open mooko.app in Safari.",
              "Tap the Share button (the square with an arrow).",
              "Scroll down and tap “Add to Home Screen”.",
              "Tap “Add”. Mooko appears on your home screen.",
            ]}
          />
          <Steps
            title="Android (Chrome or Samsung Internet)"
            steps={[
              "Open mooko.app in Chrome or Samsung Internet.",
              "Tap “Install app” if a banner appears — or open the browser menu (⋮ or ≡).",
              "Choose “Install app” or “Add to Home screen”.",
              "Confirm. Mooko appears with your other apps.",
            ]}
          />
          <Steps
            title="Computer (Chrome or Edge)"
            steps={["Open mooko.app.", "Click the install icon at the right end of the address bar.", "Click “Install”."]}
          />
          <p className="text-sm text-muted-foreground">
            Installed Mooko still needs an internet connection to load menus and save changes. You&apos;ll be told when
            you&apos;re offline — nothing is sent until you&apos;re back online.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
