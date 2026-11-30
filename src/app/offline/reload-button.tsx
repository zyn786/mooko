"use client"

import { Button } from "@/components/ui/button"

export function ReloadButton() {
  return (
    <Button size="lg" className="mt-2 h-12" onClick={() => window.location.reload()}>
      Try again
    </Button>
  )
}
