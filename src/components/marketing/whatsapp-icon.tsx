import { SocialIcon } from "@/features/public-page/components/social-icon"

/** WhatsApp glyph (same one the guest page uses), sized by className. Decorative. */
export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return <SocialIcon platform="whatsapp" className={className} />
}
