"use client"

import "./globals.css"

/** Last-resort boundary when the root layout itself fails. Plain markup: no app providers exist here. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background font-sans text-foreground antialiased">
        <main
          role="alert"
          className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center"
        >
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-muted-foreground">Mooko couldn&apos;t load. Check your connection and try again.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={reset}
              className="h-11 rounded-xl bg-brand-black px-5 text-sm font-semibold text-white"
            >
              Try again
            </button>
            {/* Full reload on purpose: the app shell itself failed, so client navigation can't be trusted. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-semibold ring-1 ring-black/10"
            >
              Homepage
            </a>
          </div>
          {error.digest ? <p className="text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
        </main>
      </body>
    </html>
  )
}
