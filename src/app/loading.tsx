import Image from "next/image"

/** Route-transition loading screen: /logo/loader.svg centered on the page. */
export default function Loading() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <Image src="/logo/loader.svg" alt="" width={256} height={256} className="show-late size-20" />
      <span className="sr-only">Loading</span>
    </main>
  )
}
