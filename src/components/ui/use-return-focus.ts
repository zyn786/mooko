"use client"

import * as React from "react"

type AutoFocusHandler = (event: Event) => void

/** The control that was in use when a pop-up opened. */
function currentOpener(popup: EventTarget | null) {
  const el = document.activeElement
  if (!(el instanceof HTMLElement) || el === document.body) return null
  // A field with autoFocus already has the focus inside the pop-up.
  if (popup instanceof Node && popup.contains(el)) return null
  // Opened from a dropdown menu: the item goes away with the menu, the button that opened it stays.
  const menu = el.closest('[role="menu"]')
  if (!menu) return el
  const button = menu.getAttribute("aria-labelledby")
  return button ? document.getElementById(button) : null
}

/**
 * Gives the focus back to the control that opened a pop-up. Radix does this only for pop-ups with
 * their own Trigger; one opened from state (a confirm box, "Add category") left the focus nowhere,
 * so keyboard users started again at the top of the page.
 */
export function useReturnFocus({
  onOpenAutoFocus,
  onCloseAutoFocus,
}: {
  onOpenAutoFocus?: AutoFocusHandler
  onCloseAutoFocus?: AutoFocusHandler
}) {
  const opener = React.useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus: (event: Event) => {
      opener.current = currentOpener(event.currentTarget)
      onOpenAutoFocus?.(event)
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event)
      const el = opener.current
      opener.current = null
      if (event.defaultPrevented || !el?.isConnected) return
      event.preventDefault()
      el.focus({ preventScroll: true })
    },
  }
}
