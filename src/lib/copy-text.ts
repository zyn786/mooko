/**
 * Copies text, or returns false when this browser refuses. `near` is an element inside the open
 * sheet: the older way needs a selected field, and a sheet keeps focus inside itself.
 */
export async function copyText(text: string, near: HTMLElement = document.body): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // In-app browsers often block the clipboard API: try the older way.
  }
  const box = Object.assign(document.createElement("textarea"), { value: text, readOnly: true })
  box.style.cssText = "position:fixed;opacity:0"
  near.append(box)
  box.select()
  let ok = false
  try {
    ok = document.execCommand("copy")
  } catch {
    // Not allowed either: the caller asks the guest to copy by hand.
  }
  box.remove()
  return ok
}
