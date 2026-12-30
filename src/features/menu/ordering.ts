import type { ReactNode } from "react"
import type { MenuItem } from "./queries"

/** What table orders (V2) plug into the guest menu. Without it the menu is only for reading. */
export type MenuOrdering = {
  /** How many of each dish are in the bag. */
  counts: ReadonlyMap<string, number>
  /** One of each, with the option its price belongs to. False when the bag can't take more. */
  add: (items: MenuItem[]) => boolean
  openBag: () => void
  /** The dish sheet is opened from the menu and from the bag. */
  dish: MenuItem | null
  onDish: (item: MenuItem | null) => void
  /** Size, note, `more` (what goes with it) and the pinned Add button. */
  form: (item: MenuItem, more: ReactNode) => ReactNode
  /** Dishes this guest ordered before, newest first. */
  past: string[]
  /** "View order" or the order being made; null while there is neither. */
  button: ReactNode
}
