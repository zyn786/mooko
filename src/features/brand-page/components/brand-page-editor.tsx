"use client"

import { useState, useTransition } from "react"
import { ArrowDownIcon, ArrowUpIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { ImageUpload } from "@/components/image-upload"
import { saveBrandPage } from "../actions"
import { FEATURE_ICONS, LINK_ICONS } from "../icons"
import { MAX_FEATURES, MAX_LINKS, type BrandFeature, type BrandLink, type BrandPage } from "../schemas"

type Errors = Record<string, string | undefined>

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j]!, next[i]!]
  return next
}

/** Super Admin editor for mooko.app/b/mooko. Everything saves together; the page updates at once. */
export function BrandPageEditor({ initial }: { initial: BrandPage }) {
  const [page, setPage] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [pending, startTransition] = useTransition()
  const set = <K extends keyof BrandPage>(key: K, value: BrandPage[K]) => setPage((p) => ({ ...p, [key]: value }))
  const setLink = (i: number, patch: Partial<BrandLink>) =>
    set(
      "links",
      page.links.map((l, j) => (j === i ? { ...l, ...patch } : l)),
    )
  const setFeature = (i: number, patch: Partial<BrandFeature>) =>
    set(
      "features",
      page.features.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    )

  const setFounder = (patch: Partial<BrandPage["founder"]>) => set("founder", { ...page.founder, ...patch })

  function save() {
    startTransition(async () => {
      const result = await saveBrandPage(page)
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Top of the page</CardTitle>
          <CardDescription>Shown under the Mooko logo.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="bp-subtitle" label="Subtitle" error={errors.subtitle}>
            <Input
              id="bp-subtitle"
              className="h-11"
              value={page.subtitle}
              maxLength={80}
              onChange={(e) => set("subtitle", e.target.value)}
            />
          </FormField>
          <FormField id="bp-cta" label="Main button text" error={errors.ctaLabel} hint="The button opens sign-up.">
            <Input
              id="bp-cta"
              className="h-11"
              value={page.ctaLabel}
              maxLength={40}
              onChange={(e) => set("ctaLabel", e.target.value)}
            />
          </FormField>
          <FormField id="bp-intro" label="Intro" error={errors.intro} className="sm:col-span-2">
            <Textarea id="bp-intro" rows={3} value={page.intro} maxLength={300} onChange={(e) => set("intro", e.target.value)} />
          </FormField>
          <FormField id="bp-note" label="Small print under the button" error={errors.ctaNote} className="sm:col-span-2">
            <Input
              id="bp-note"
              className="h-11"
              value={page.ctaNote}
              maxLength={80}
              onChange={(e) => set("ctaNote", e.target.value)}
            />
          </FormField>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <Switch
              checked={page.showWhatsapp}
              onCheckedChange={(v) => set("showWhatsapp", v)}
              aria-label="Show WhatsApp button"
            />
            Show WhatsApp button
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <Switch checked={page.showEmail} onCheckedChange={(v) => set("showEmail", v)} aria-label="Show email button" />
            Show email button
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Made by</CardTitle>
          <CardDescription>The founder profile near the bottom of the page. Hidden while the name is empty.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <ImageUpload
              signUrl="/api/admin/uploads/sign"
              label="Photo"
              value={page.founder.photoUrl}
              onChange={(url) => setFounder({ photoUrl: url })}
            />
            {errors["founder.photoUrl"] ? <p className="mt-1 text-sm text-destructive">{errors["founder.photoUrl"]}</p> : null}
          </div>
          <FormField id="bp-founder-name" label="Name" error={errors["founder.name"]}>
            <Input
              id="bp-founder-name"
              className="h-11"
              value={page.founder.name}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => setFounder({ name: e.target.value })}
            />
          </FormField>
          <FormField id="bp-founder-role" label="Role" error={errors["founder.role"]} hint="e.g. Founder, Mooko">
            <Input
              id="bp-founder-role"
              className="h-11"
              value={page.founder.role}
              maxLength={60}
              onChange={(e) => setFounder({ role: e.target.value })}
            />
          </FormField>
          <FormField id="bp-founder-bio" label="About" error={errors["founder.bio"]} className="sm:col-span-2">
            <Textarea
              id="bp-founder-bio"
              rows={4}
              value={page.founder.bio}
              maxLength={400}
              onChange={(e) => setFounder({ bio: e.target.value })}
            />
          </FormField>
          <FormField
            id="bp-founder-link"
            label="Profile link (optional)"
            error={errors["founder.linkUrl"]}
            hint="LinkedIn, Instagram or a personal site. Full https:// link."
            className="sm:col-span-2"
          >
            <Input
              id="bp-founder-link"
              className="h-11 font-mono text-sm"
              type="url"
              inputMode="url"
              value={page.founder.linkUrl ?? ""}
              maxLength={300}
              placeholder="https://www.linkedin.com/in/…"
              onChange={(e) => setFounder({ linkUrl: e.target.value })}
            />
          </FormField>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Links</CardTitle>
          <CardDescription>
            Up to {MAX_LINKS}. Use a Mooko page like <code>/pricing</code>, or a full <code>https://</code> link.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {page.links.length === 0 ? <p className="text-sm text-muted-foreground">No links. The section is hidden.</p> : null}
          {page.links.map((l, i) => (
            <fieldset key={i} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_1fr_9rem_auto]">
              <legend className="sr-only">Link {i + 1}</legend>
              <FormField id={`bp-link-${i}-label`} label="Label" error={errors[`links.${i}.label`]}>
                <Input
                  id={`bp-link-${i}-label`}
                  className="h-11"
                  value={l.label}
                  maxLength={40}
                  onChange={(e) => setLink(i, { label: e.target.value })}
                />
              </FormField>
              <FormField id={`bp-link-${i}-hint`} label="Small text" error={errors[`links.${i}.hint`]}>
                <Input
                  id={`bp-link-${i}-hint`}
                  className="h-11"
                  value={l.hint}
                  maxLength={60}
                  onChange={(e) => setLink(i, { hint: e.target.value })}
                />
              </FormField>
              <FormField id={`bp-link-${i}-href`} label="Goes to" error={errors[`links.${i}.href`]}>
                <Input
                  id={`bp-link-${i}-href`}
                  className="h-11 font-mono text-sm"
                  value={l.href}
                  maxLength={300}
                  placeholder="/pricing"
                  onChange={(e) => setLink(i, { href: e.target.value })}
                />
              </FormField>
              <FormField id={`bp-link-${i}-icon`} label="Icon">
                <Select value={l.icon} onValueChange={(v) => setLink(i, { icon: v as BrandLink["icon"] })}>
                  <SelectTrigger id={`bp-link-${i}-icon`} className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(LINK_ICONS).map(([key, { icon: Icon, label }]) => (
                      <SelectItem key={key} value={key}>
                        <Icon aria-hidden /> {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <RowControls
                name={l.label || `link ${i + 1}`}
                canUp={i > 0}
                canDown={i < page.links.length - 1}
                onMove={(dir) => set("links", move(page.links, i, dir))}
                onRemove={() =>
                  set(
                    "links",
                    page.links.filter((_, j) => j !== i),
                  )
                }
              />
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={page.links.length >= MAX_LINKS}
            onClick={() => set("links", [...page.links, { label: "", hint: "", href: "/", icon: "info" }])}
          >
            <PlusIcon aria-hidden /> Add link
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Feature list</CardTitle>
          <CardDescription>Up to {MAX_FEATURES}. Leave the list empty to hide the section.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <FormField id="bp-features-title" label="Section heading" error={errors.featuresTitle}>
            <Input
              id="bp-features-title"
              className="h-11"
              value={page.featuresTitle}
              maxLength={60}
              onChange={(e) => set("featuresTitle", e.target.value)}
            />
          </FormField>
          {page.features.map((f, i) => (
            <fieldset key={i} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_2fr_9rem_auto]">
              <legend className="sr-only">Feature {i + 1}</legend>
              <FormField id={`bp-feat-${i}-title`} label="Title" error={errors[`features.${i}.title`]}>
                <Input
                  id={`bp-feat-${i}-title`}
                  className="h-11"
                  value={f.title}
                  maxLength={40}
                  onChange={(e) => setFeature(i, { title: e.target.value })}
                />
              </FormField>
              <FormField id={`bp-feat-${i}-body`} label="Description" error={errors[`features.${i}.body`]}>
                <Input
                  id={`bp-feat-${i}-body`}
                  className="h-11"
                  value={f.body}
                  maxLength={120}
                  onChange={(e) => setFeature(i, { body: e.target.value })}
                />
              </FormField>
              <FormField id={`bp-feat-${i}-icon`} label="Icon">
                <Select value={f.icon} onValueChange={(v) => setFeature(i, { icon: v as BrandFeature["icon"] })}>
                  <SelectTrigger id={`bp-feat-${i}-icon`} className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(FEATURE_ICONS).map(([key, { icon: Icon, label }]) => (
                      <SelectItem key={key} value={key}>
                        <Icon aria-hidden /> {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <RowControls
                name={f.title || `feature ${i + 1}`}
                canUp={i > 0}
                canDown={i < page.features.length - 1}
                onMove={(dir) => set("features", move(page.features, i, dir))}
                onRemove={() =>
                  set(
                    "features",
                    page.features.filter((_, j) => j !== i),
                  )
                }
              />
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={page.features.length >= MAX_FEATURES}
            onClick={() => set("features", [...page.features, { title: "", body: "", icon: "sparkles" }])}
          >
            <PlusIcon aria-hidden /> Add feature
          </Button>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-1 flex items-center gap-3 border-t bg-background/95 px-1 py-3 backdrop-blur">
        <Button type="submit" className="min-h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Save page
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="min-h-11"
          disabled={pending}
          onClick={() => (setPage(initial), setErrors({}))}
        >
          Undo changes
        </Button>
      </div>
    </form>
  )
}

function RowControls({
  name,
  canUp,
  canDown,
  onMove,
  onRemove,
}: {
  name: string
  canUp: boolean
  canDown: boolean
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        disabled={!canUp}
        onClick={() => onMove(-1)}
        aria-label={`Move ${name} up`}
      >
        <ArrowUpIcon aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        disabled={!canDown}
        onClick={() => onMove(1)}
        aria-label={`Move ${name} down`}
      >
        <ArrowDownIcon aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        className="text-destructive"
        onClick={onRemove}
        aria-label={`Remove ${name}`}
      >
        <Trash2Icon aria-hidden />
      </Button>
    </div>
  )
}
