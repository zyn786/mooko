import {
  CalendarIcon,
  ClockIcon,
  GlobeIcon,
  InfoIcon,
  LogInIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  PhoneIcon,
  QrCodeIcon,
  ReceiptTextIcon,
  SparklesIcon,
  StarIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import type { FEATURE_ICON_KEYS, LINK_ICON_KEYS } from "./schemas"

export const LINK_ICONS: Record<(typeof LINK_ICON_KEYS)[number], { icon: LucideIcon; label: string }> = {
  receipt: { icon: ReceiptTextIcon, label: "Receipt" },
  sparkles: { icon: SparklesIcon, label: "Sparkles" },
  login: { icon: LogInIcon, label: "Sign in" },
  globe: { icon: GlobeIcon, label: "Globe" },
  phone: { icon: PhoneIcon, label: "Phone" },
  map: { icon: MapPinIcon, label: "Map pin" },
  calendar: { icon: CalendarIcon, label: "Calendar" },
  info: { icon: InfoIcon, label: "Info" },
  star: { icon: StarIcon, label: "Star" },
}

export const FEATURE_ICONS: Record<(typeof FEATURE_ICON_KEYS)[number], { icon: LucideIcon; label: string }> = {
  menu: { icon: UtensilsIcon, label: "Menu" },
  wifi: { icon: WifiIcon, label: "Wi-Fi" },
  feedback: { icon: MessageSquareHeartIcon, label: "Feedback" },
  qr: { icon: QrCodeIcon, label: "QR code" },
  star: { icon: StarIcon, label: "Star" },
  clock: { icon: ClockIcon, label: "Clock" },
  map: { icon: MapPinIcon, label: "Map pin" },
  sparkles: { icon: SparklesIcon, label: "Sparkles" },
}
