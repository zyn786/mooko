"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ClockIcon, StarIcon, UploadIcon, UtensilsIcon, WifiIcon } from "lucide-react"
import { uploadImage } from "@/components/image-upload"
import { ACCEPTED_TYPES } from "@/lib/image-prep"
import { savePlace } from "../setup-actions"
import { Chip, DockButton, FieldError, SETUP_FIELD, SetupShell, StepHead } from "./setup-parts"
import type { SetupPlace, StepNav } from "./setup-wizard"

const CITIES = ["Islamabad", "Lahore", "Karachi"]
const PREVIEW = [
  [UtensilsIcon, "Menu"],
  [WifiIcon, "Wi-Fi"],
  [ClockIcon, "Hours"],
  [StarIcon, "Reviews"],
] as const

const initials = (name: string) =>
  (name.trim() || "Your Café")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => [...w][0]!.toUpperCase())
    .join("")

/** Name, city and logo. Continuing creates the café the first time; after that it saves the changes. */
export function PlaceStep({ nav, place }: { nav: StepNav; place: SetupPlace | null }) {
  /** Created on an earlier try whose logo upload failed: save to it, never make a second one. */
  const [id, setId] = useState(place?.id)
  const [name, setName] = useState(place?.name ?? "")
  const [city, setCity] = useState(place?.city ?? "")
  const [other, setOther] = useState(Boolean(place?.city && !CITIES.includes(place.city)))
  const [logo, setLogo] = useState<{ file: File; url: string } | null>(null)
  const [errors, setErrors] = useState<{ name?: string; city?: string; form?: string }>({})
  const [saving, startSaving] = useTransition()
  const nameRef = useRef<HTMLInputElement>(null)
  const logoUrl = logo?.url ?? place?.logoUrl ?? null

  useEffect(() => () => void (logo && URL.revokeObjectURL(logo.url)), [logo])

  function save() {
    if (!name.trim()) {
      setErrors({ name: "Add your café name." })
      nameRef.current?.focus()
      return
    }
    setErrors({})
    startSaving(async () => {
      const values = { name, city }
      const saved = await savePlace({ restaurantId: id, ...values })
      if (!saved.ok) {
        setErrors({ name: saved.fieldErrors?.name, city: saved.fieldErrors?.city, form: saved.fieldErrors ? undefined : saved.error })
        return
      }
      const placeId = saved.data!.id
      setId(placeId)
      if (logo) {
        try {
          // Images are stored per café, so the logo goes up once the café exists.
          const url = await uploadImage(logo.file, { restaurantId: placeId, kind: "logo" })
          const result = await savePlace({ restaurantId: placeId, ...values, logoUrl: url })
          if (!result.ok) throw new Error(result.error)
        } catch (e) {
          const why = e instanceof Error && !(e instanceof TypeError) ? e.message : "No connection."
          setErrors({ form: `Your café is saved, but the logo isn't. ${why} Try another picture, or continue without it.` })
          setLogo(null)
          return
        }
      }
      nav.next()
    })
  }

  return (
    <SetupShell
      step="place"
      done={nav.done}
      onBack={nav.back}
      // Everything after this needs a café to save to.
      onSkip={place ? nav.next : undefined}
      dock={
        <DockButton onClick={save} busy={saving}>
          {saving ? "Saving…" : "Continue"}
        </DockButton>
      }
    >
      <StepHead title="Name your place.">This is what your guests see.</StepHead>

      <section aria-label="Guest page preview" className="rounded-3xl bg-brand-black p-4 text-white">
        <div className="flex items-center gap-3.5">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local pick or an already resized upload
            <img src={logoUrl} alt="Your logo" className="size-16 shrink-0 rounded-2xl bg-white object-cover" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-lime font-heading text-xl font-extrabold text-brand-black">
              {initials(name)}
            </span>
          )}
          <div className="min-w-0">
            <p className="setup-h2 truncate pb-0.5 text-[1.625rem]">{name.trim() || "Your café"}</p>
            <p className="truncate text-white/70">{city.trim() || "Your city"}</p>
          </div>
        </div>
        <ul aria-hidden className="mt-4 grid grid-cols-4 gap-2">
          {PREVIEW.map(([Icon, label]) => (
            <li key={label} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 py-2.5 text-[0.8125rem] font-medium">
              <Icon className="size-5 text-brand-lime" strokeWidth={2.2} />
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section className="setup-card flex flex-col gap-4 p-4">
        <div>
          <label htmlFor="setup-name" className="mb-1.5 block font-semibold">
            Café name
          </label>
          <input
            ref={nameRef}
            id="setup-name"
            autoComplete="organization"
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setErrors({})
            }}
            placeholder="e.g. Chai Corner"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "setup-name-error" : undefined}
            className={SETUP_FIELD}
          />
          <FieldError id="setup-name-error">{errors.name}</FieldError>
        </div>

        <fieldset>
          <legend className="mb-1.5 font-semibold">City</legend>
          <div className="grid grid-cols-2 gap-2">
            {CITIES.map((c) => (
              <Chip
                key={c}
                on={!other && city === c}
                onClick={() => {
                  setOther(false)
                  setCity(c)
                }}
              >
                {c}
              </Chip>
            ))}
            <Chip
              on={other}
              onClick={() => {
                if (!other) setCity("")
                setOther(true)
              }}
            >
              Other
            </Chip>
          </div>
          {other ? (
            <input
              aria-label="Your city"
              autoFocus={!place}
              autoComplete="address-level2"
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Type your city"
              className={`${SETUP_FIELD} mt-2`}
            />
          ) : null}
          <FieldError id="setup-city-error">{errors.city}</FieldError>
        </fieldset>

        <label className="flex h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed px-4 font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground hover:border-foreground">
          <UploadIcon className="size-5 shrink-0" strokeWidth={2.2} aria-hidden />
          {logoUrl ? "Change logo" : "Add your logo"}
          {logoUrl ? null : <span className="ml-auto font-normal text-muted-foreground">Optional</span>}
          <input
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) setLogo({ file, url: URL.createObjectURL(file) })
              e.target.value = ""
            }}
          />
        </label>
        <FieldError id="setup-form-error">{errors.form}</FieldError>
      </section>
    </SetupShell>
  )
}
