"use client"

import { useEffect } from "react"

/**
 * Tiny browser-only bus between the settings forms and the live preview panel.
 * - `notifyPreviewSaved()` after a successful save: the preview reloads (debounced).
 * - `usePreviewDirty(source, dirty)` while a form has unsaved edits: the preview shows
 *   "Preview shows the saved version".
 */
const SAVED = "mooko:preview-saved"
const DIRTY = "mooko:preview-dirty"

export type PreviewDirtyDetail = { source: string; dirty: boolean }

export function notifyPreviewSaved() {
  window.dispatchEvent(new Event(SAVED))
}

export function onPreviewSaved(listener: () => void) {
  window.addEventListener(SAVED, listener)
  return () => window.removeEventListener(SAVED, listener)
}

export function onPreviewDirty(listener: (detail: PreviewDirtyDetail) => void) {
  const handler = (e: Event) => listener((e as CustomEvent<PreviewDirtyDetail>).detail)
  window.addEventListener(DIRTY, handler)
  return () => window.removeEventListener(DIRTY, handler)
}

export function usePreviewDirty(source: string, dirty: boolean) {
  useEffect(() => {
    const send = (value: boolean) =>
      window.dispatchEvent(new CustomEvent<PreviewDirtyDetail>(DIRTY, { detail: { source, dirty: value } }))
    send(dirty)
    return () => {
      send(false)
    }
  }, [source, dirty])
}
