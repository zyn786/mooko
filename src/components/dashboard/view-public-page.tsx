import Link from "next/link"
import { ExternalLinkIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ViewPublicPage({ slug }: { slug: string }) {
  return (
    <Button asChild variant="outline" className="h-11 bg-white">
      <Link href={`/b/${slug}`} target="_blank" rel="noopener">
        View public page
        <ExternalLinkIcon aria-hidden />
      </Link>
    </Button>
  )
}
