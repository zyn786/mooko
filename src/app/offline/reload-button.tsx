"use client"

import { Button } from "@/components/ui/button"

export function ReloadButton() {
  return (
    <Button size="lg" className="mt-2 min-h-12" onClick={() => window.location.reload()}>
      Try again
    </Button>
  )
}
