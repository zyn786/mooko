"use client"

import { PrinterIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <Button type="button" className="min-h-11" onClick={() => window.print()}>
      <PrinterIcon aria-hidden /> {label}
    </Button>
  )
}
