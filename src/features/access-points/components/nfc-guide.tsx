"use client"

import { useEffect, useState } from "react"
import { ChevronDownIcon, CircleCheckIcon, CopyIcon, NfcIcon, PencilLineIcon, SmartphoneIcon } from "lucide-react"

const STEPS = [
  { icon: CopyIcon, title: "Copy the link", body: "Create an NFC code above and copy its link." },
  { icon: SmartphoneIcon, title: "Get a writer app", body: "Install a free app such as “NFC Tools”." },
  {
    icon: PencilLineIcon,
    title: "Write it",
    body: "Choose Write → Add a record → URL, paste the link, then hold the tag to your phone.",
  },
  {
    icon: CircleCheckIcon,
    title: "Test it",
    body: "Tap the tag with another phone. Your page opens, no app needed.",
  },
]

/**
 * How to write an NFC tag. Phones: collapsed behind the heading button. From sm up the steps are
 * always shown (CSS only, so there is no layout shift on load) and the button is inert to the pointer.
 */
export function NfcGuide() {
  const [open, setOpen] = useState(false)

  // "How to write a tag" on an NFC card links to #nfc-heading: open the steps when it's followed.
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#nfc-heading") setOpen(true)
    }
    onHash()
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  return (
    <section
      aria-labelledby="nfc-heading"
      data-open={open ? "true" : "false"}
      className="group rounded-2xl border bg-white p-5 max-sm:p-3.5 sm:p-6"
    >
      <h2 id="nfc-heading">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="nfc-steps"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-start gap-3 rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:-m-1 max-sm:p-1 sm:pointer-events-none"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
            <NfcIcon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-lg font-bold max-sm:text-xl">Writing an NFC tag</span>
            <span className="block text-sm text-muted-foreground max-sm:text-[13px]">
              Works with any standard NTAG213/215/216 sticker or card. Takes about a minute.
            </span>
          </span>
          <ChevronDownIcon
            className="mt-2.5 size-5 shrink-0 text-muted-foreground transition-transform group-data-[open=true]:rotate-180 motion-reduce:transition-none sm:hidden"
            aria-hidden
          />
        </button>
      </h2>
      <ol
        id="nfc-steps"
        className="mt-4 grid gap-3 max-sm:hidden max-sm:gap-0 max-sm:group-data-[open=true]:grid sm:mt-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className="relative flex items-start gap-3 rounded-xl bg-muted/50 p-3 pr-8 max-sm:rounded-none max-sm:bg-transparent max-sm:px-0 max-sm:py-3 max-sm:not-first:border-t sm:block sm:p-4"
          >
            <span className="absolute top-3 right-3 font-heading text-xs font-bold text-muted-foreground tabular-nums max-sm:top-3 max-sm:right-0">
              {String(i + 1).padStart(2, "0")}
            </span>
            <s.icon className="mt-0.5 size-5 shrink-0 sm:mt-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold max-sm:text-[1.0625rem] max-sm:leading-snug sm:mt-3">{s.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground max-sm:text-[13px] sm:mt-1">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
