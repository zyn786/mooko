"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PT_KEY } from "./page-transition-key";
import "./page-transition.css";

/** Minimum time the cover stays up so the rings finish tracing (60ms + 120ms delay + 360ms trace ≈ 480ms, lift overlaps the end). */
const MIN_COVER_MS = 450;
/** Lift (440ms) + page glide (520ms) before the layer goes idle. */
const REVEAL_MS = 540;
/** Give up (and uncover) if the route never changes, e.g. a failed navigation. */
const MAX_COVER_MS = 4000;

/** Transitions run only between public site pages, never inside the app or guest pages. */
function isPublic(path: string) {
  return !/^\/(dashboard|super-admin|b|api|auth|onboarding|terminal|wallet)(\/|$)/.test(
    path,
  );
}

/**
 * Page change animation for the public site (owner 2026-12-10): on an internal link click a black
 * layer rises from the bottom while Mooko's two lime rings trace, then it lifts off the new page.
 *
 * Works for both Next <Link> (client navigation: we wait for the pathname to change) and plain
 * <a> (full load: a sessionStorage flag tells the inline script on the next page to start
 * covered and lift). It never blocks or delays the navigation itself, ignores new-tab/modifier
 * clicks, hash links on the same page, and is off under prefers-reduced-motion.
 */
export function PageTransitionClient() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");
  const started = useRef(0);
  const fromPath = useRef(pathname);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      // Capture phase: runs before Next <Link> calls preventDefault for client navigation.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download"))
        return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname)
        return;
      if (!isPublic(location.pathname) || !isPublic(url.pathname)) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      started.current = performance.now();
      fromPath.current = location.pathname;
      try {
        sessionStorage.setItem(PT_KEY, String(Date.now()));
      } catch {}
      setPhase("cover");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Client navigation finished: lift once the rings have had time to trace.
  useEffect(() => {
    if (phase !== "cover") return;
    const timers: number[] = [];
    if (pathname !== fromPath.current) {
      try {
        sessionStorage.removeItem(PT_KEY);
      } catch {}
      const wait = Math.max(
        0,
        MIN_COVER_MS - (performance.now() - started.current),
      );
      timers.push(window.setTimeout(() => setPhase("reveal"), wait));
    } else {
      timers.push(window.setTimeout(() => setPhase("reveal"), MAX_COVER_MS));
    }
    return () => timers.forEach(clearTimeout);
  }, [pathname, phase]);

  useEffect(() => {
    if (phase !== "reveal") return;
    // The new page's <main> glides up while the cover lifts (page-transition.css).
    const root = document.documentElement;
    root.dataset.ptEnter = "";
    const t = window.setTimeout(() => {
      delete root.dataset.ptEnter;
      setPhase("idle");
    }, REVEAL_MS);
    return () => {
      clearTimeout(t);
      delete root.dataset.ptEnter;
    };
  }, [phase]);

  return <TransitionLayer phase={phase} />;
}

/** The overlay itself; also the server-rendered Suspense fallback (phase idle). */
export function TransitionLayer({
  phase,
}: {
  phase: "idle" | "cover" | "reveal";
}) {
  return (
    <div className="pt" data-phase={phase} aria-hidden>
      <svg className="pt-rings" viewBox="130 13 168 120" fill="none">
        <defs>
          <mask
            id="pt-mask-l"
            maskUnits="userSpaceOnUse"
            x="130"
            y="13"
            width="168"
            height="120"
          >
            <rect x="130" y="13" width="168" height="120" fill="white" />
            <circle
              cx="238"
              cy="73"
              r="46"
              stroke="black"
              strokeWidth="30"
              strokeDasharray="64 226"
              strokeDashoffset="-65.5"
            />
          </mask>
          <mask
            id="pt-mask-r"
            maskUnits="userSpaceOnUse"
            x="130"
            y="13"
            width="168"
            height="120"
          >
            <rect x="130" y="13" width="168" height="120" fill="white" />
            <circle
              cx="190"
              cy="73"
              r="46"
              stroke="black"
              strokeWidth="30"
              strokeDasharray="64 226"
              strokeDashoffset="-210"
            />
          </mask>
        </defs>
        <g mask="url(#pt-mask-l)">
          <circle
            className="pt-ring"
            cx="190"
            cy="73"
            r="46"
            strokeWidth="22"
            strokeLinecap="round"
            transform="rotate(58.55 190 73)"
          />
        </g>
        <g mask="url(#pt-mask-r)">
          <circle
            className="pt-ring pt-ring-2"
            cx="238"
            cy="73"
            r="46"
            strokeWidth="22"
            strokeLinecap="round"
            transform="rotate(238.55 238 73)"
          />
        </g>
      </svg>
    </div>
  );
}
