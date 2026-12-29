"use client"

import { useState, useTransition } from "react"
import { EyeIcon, EyeOffIcon, Loader2Icon, LockIcon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { removeWifi, saveWifi } from "../actions"
import type { WifiSettings } from "../dashboard-queries"

export function WifiForm({ restaurantId, initial }: { restaurantId: string; initial: WifiSettings }) {
  const [ssid, setSsid] = useState(initial?.ssid ?? "")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [security, setSecurity] = useState<"WPA" | "WEP" | "nopass">(initial?.security ?? "WPA")
  const [isVisible, setIsVisible] = useState(initial?.isVisible ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)

  function save() {
    startTransition(async () => {
      const result = await saveWifi({ restaurantId, ssid, password, security, isVisible })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        setPassword("")
      } else toast.error(result.error)
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await removeWifi({ restaurantId })
      if (result.ok) {
        toast.success(result.message ?? "Removed.")
        setSsid("")
        setPassword("")
      } else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Guest Wi-Fi</CardTitle>
        <CardDescription className="flex items-start gap-2">
          <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          The password is encrypted and only shown to guests who tap &ldquo;Wi-Fi&rdquo; on your page.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="wifi-ssid" label="Network name (SSID)" error={errors.ssid}>
            <Input
              id="wifi-ssid"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
              autoComplete="off"
              className="h-11 bg-white"
              aria-invalid={errors.ssid ? true : undefined}
              aria-describedby={describedBy("wifi-ssid", errors.ssid)}
            />
          </FormField>
          <FormField id="wifi-security" label="Security">
            <Select value={security} onValueChange={(v) => setSecurity(v as typeof security)}>
              <SelectTrigger id="wifi-security" className="h-11 w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WPA">WPA / WPA2 / WPA3</SelectItem>
                <SelectItem value="WEP">WEP</SelectItem>
                <SelectItem value="nopass">Open (no password)</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          {security !== "nopass" ? (
            <div className="sm:col-span-2">
              <FormField
                id="wifi-password"
                label="Password"
                hint={initial?.hasPassword ? "Leave blank to keep the current password." : undefined}
                error={errors.password}
              >
                <div className="flex gap-2">
                  <Input
                    id="wifi-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder={initial?.hasPassword ? "••••••••" : ""}
                    className="h-11 bg-white"
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={describedBy("wifi-password", errors.password, initial?.hasPassword)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="h-11 w-11 bg-white"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </Button>
                </div>
              </FormField>
            </div>
          ) : null}
        </div>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Show Wi-Fi on my page</span>
          <Switch checked={isVisible} onCheckedChange={setIsVisible} aria-label="Show Wi-Fi on my page" />
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" className="h-11" onClick={save} disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save Wi-Fi
          </Button>
          {initial ? (
            <Button type="button" variant="ghost" className="h-11 text-destructive" onClick={() => setConfirming(true)} disabled={pending}>
              Remove Wi-Fi
            </Button>
          ) : null}
        </div>
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title="Remove the Wi-Fi network?"
          description="Guests won't see the Wi-Fi button on your page any more. You can add the network again later."
          confirmLabel="Remove Wi-Fi"
          destructive
          onConfirm={remove}
        />
      </CardContent>
    </Card>
  )
}
