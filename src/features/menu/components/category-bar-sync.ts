/**
 * category-bar-sync.ts — framework-free controller for a sticky, horizontally
 * scrolling category chip bar (MOOKo dashboard, phones).
 *
 * It does five things:
 *  1. Scroll-spy: the chip for the section under the sticky bar becomes active.
 *  2. Follow: the active chip is centred in the free part of the bar
 *     (the area left of the pinned "+ Category" pill), unless the person is
 *     dragging the bar themselves.
 *  3. Tap: a chip tap sets the active chip at once, scrolls the page so the
 *     section title lands just below the sticky bar, and mutes the spy until
 *     that scroll has settled (no flicker through the chips in between).
 *  4. Edge state: sets data-scrolled / data-end ("true"|"false") on the scroller so CSS can
 *     show a fade on the start side and drop the pinned pill's fade at the end.
 *  5. Publishes --category-offset (height of everything sticky) on <html> so
 *     sections can use `scroll-mt-[var(--category-offset)]` for plain #hash links.
 *
 * It never touches classes or aria-current: it reports the active id through
 * onActiveChange and the UI layer (React state) renders it.
 */

export type CategoryBarSyncOptions = {
  /** The horizontally scrolling element that holds the chips (the <nav>). */
  scroller: HTMLElement;
  /** Fires when the active category changes (scroll-spy or tap). */
  onActiveChange: (id: string) => void;
  /** The `position: sticky` element above the content. Default: scroller. */
  stickyEl?: HTMLElement;
  /** Section element id for a chip id. Default: id => `category-${id}`. */
  sectionId?: (id: string) => string;
  /** Chip selector. Default: 'a[data-chip]' (the chip id is data-chip). */
  chipSelector?: string;
  /** The pinned "+ Category" <li>. Default: '[data-chip-pinned]'. */
  pinnedSelector?: string;
  /**
   * Extra px to add to the sticky offset. Use a negative number when the sticky bar has been slid
   * up out of the way (e.g. a header that hides on scroll): return -headerHeight while it is hidden.
   */
  offsetAdjust?: () => number;
};

export type CategoryBarSync = {
  /** Scroll to a category and make it active. Waits (≈1s) for the section to exist. */
  jumpTo: (id: string) => void;
  /** Re-reads the current category: a filter hides and shows sections without a scroll event. */
  refresh: () => void;
  destroy: () => void;
};

const GAP = 12; // px between the sticky bar and a section title after a jump
const PAUSE_MS = 1800; // leave the bar alone this long after the person touches it
const SETTLE_START_MS = 250; // wait for a programmatic scroll to start
const SETTLE_IDLE_MS = 160; // ...and to stop (fallback when `scrollend` is missing)
const HARD_UNLOCK_MS = 2200;

export function createCategoryBarSync(opts: CategoryBarSyncOptions): CategoryBarSync {
  const { scroller, onActiveChange } = opts;
  const stickyEl = opts.stickyEl ?? scroller;
  const chipSelector = opts.chipSelector ?? 'a[data-chip]';
  const pinnedSelector = opts.pinnedSelector ?? '[data-chip-pinned]';
  const sectionId = opts.sectionId ?? ((id: string) => `category-${id}`);

  let activeId: string | null = null;
  let locked = false;
  let pausedUntil = 0;
  let raf = 0;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let hardTimer: ReturnType<typeof setTimeout> | undefined;
  let recenterTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;

  const behavior = (): ScrollBehavior =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  const chips = () => Array.from(scroller.querySelectorAll<HTMLElement>(chipSelector));
  const chipFor = (id: string) => chips().find((c) => c.dataset.chip === id) ?? null;
  const sectionFor = (id: string) => document.getElementById(sectionId(id));

  /** Distance from the top of the viewport to the bottom of everything sticky. */
  const stickyOffset = () => {
    const cs = getComputedStyle(stickyEl);
    if (cs.position !== 'sticky' && cs.position !== 'fixed') return 0;
    return (parseFloat(cs.top) || 0) + stickyEl.offsetHeight + (opts.offsetAdjust?.() ?? 0);
  };

  const publishOffset = () => {
    document.documentElement.style.setProperty('--category-offset', `${stickyOffset() + GAP}px`);
  };

  // ── 1. which category is "current"? ────────────────────────────────────────
  const detectActive = (): string | null => {
    // Chips hidden by a filter have hidden sections (no position), so they are never "current".
    const list = chips().filter((c) => !c.hidden);
    if (!list.length) return null;
    const lastId = list[list.length - 1].dataset.chip!;
    const doc = document.documentElement;
    // A short last section can never reach the top, so at the very bottom the last one wins.
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 2) return lastId;
    const line = stickyOffset() + GAP + 1;
    let current = list[0].dataset.chip!;
    for (const chip of list) {
      const section = sectionFor(chip.dataset.chip!);
      if (!section) continue;
      if (section.getBoundingClientRect().top <= line) current = chip.dataset.chip!;
      else break;
    }
    return current;
  };

  // ── 2. keep the active chip in view ────────────────────────────────────────
  const centerChip = (id: string, force: boolean, instant = false) => {
    if (!force && Date.now() < pausedUntil) {
      clearTimeout(recenterTimer);
      recenterTimer = setTimeout(() => activeId && centerChip(activeId, false), pausedUntil - Date.now() + 50);
      return;
    }
    const chip = chipFor(id);
    if (!chip) return;
    // First category: rest at the very start, so whatever sits before the chips stays in view.
    if (chip === chips().find((c) => !c.hidden)) {
      scroller.scrollTo({ left: 0, behavior: instant ? 'auto' : behavior() });
      return;
    }
    const sr = scroller.getBoundingClientRect();
    const cr = chip.getBoundingClientRect();
    // Free zone = the scroller minus the pinned pill. Direction-agnostic (works in RTL).
    let left = sr.left;
    let right = sr.right;
    const pinned = scroller.querySelector<HTMLElement>(pinnedSelector);
    if (pinned && getComputedStyle(pinned).position === 'sticky') {
      const pr = pinned.getBoundingClientRect();
      if (pr.left + pr.width / 2 > sr.left + sr.width / 2) right = Math.min(right, pr.left);
      else left = Math.max(left, pr.right);
    }
    const delta = cr.left + cr.width / 2 - (left + (right - left) / 2);
    if (Math.abs(delta) < 1) return;
    scroller.scrollBy({ left: delta, behavior: instant ? 'auto' : behavior() });
  };

  const setActive = (id: string, force: boolean, instant = false) => {
    if (id !== activeId) {
      activeId = id;
      onActiveChange(id);
    }
    centerChip(id, force, instant);
  };

  // ── 3. page scroll → spy, and the "settled" lock used by taps ─────────────
  const unlock = () => {
    locked = false;
    clearTimeout(settleTimer);
    clearTimeout(hardTimer);
  };
  const armSettle = (ms: number) => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(unlock, ms);
  };

  const onWindowScroll = () => {
    if (locked) {
      armSettle(SETTLE_IDLE_MS);
      return;
    }
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (destroyed) return;
      const id = detectActive();
      if (id && id !== activeId) setActive(id, false);
    });
  };

  const jumpTo = (id: string, triesLeft = 60) => {
    if (destroyed) return;
    const section = sectionFor(id);
    if (!section || !chipFor(id)) {
      // Just created: React may not have committed the new chip/section yet.
      if (triesLeft > 0) requestAnimationFrame(() => jumpTo(id, triesLeft - 1));
      return;
    }
    locked = true;
    armSettle(SETTLE_START_MS);
    clearTimeout(hardTimer);
    hardTimer = setTimeout(unlock, HARD_UNLOCK_MS);
    setActive(id, true);
    const top = window.scrollY + section.getBoundingClientRect().top - (stickyOffset() + GAP);
    window.scrollTo({ top: Math.max(0, top), behavior: behavior() });
  };

  // ── tap on a chip (delegated, so the chip JSX stays untouched) ─────────────
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const chip = (e.target as Element | null)?.closest<HTMLElement>(chipSelector);
    if (!chip || !scroller.contains(chip)) return;
    const id = chip.dataset.chip;
    if (!id || !sectionFor(id)) return; // let the browser handle the hash
    e.preventDefault();
    jumpTo(id);
  };

  // ── person is dragging / wheeling the bar: don't fight them ───────────────
  const pause = () => {
    pausedUntil = Date.now() + PAUSE_MS;
  };

  // ── 4. edge fade state ─────────────────────────────────────────────────────
  // data-scrolled: chips are hidden on the start side. data-end: nothing is hidden behind the
  // pinned pill any more (or nothing overflows), so its fade must go or it washes out the last chip.
  const updateEdges = () => {
    const pos = Math.abs(scroller.scrollLeft);
    const max = scroller.scrollWidth - scroller.clientWidth;
    scroller.dataset.scrolled = pos > 2 ? 'true' : 'false';
    scroller.dataset.end = pos >= max - 2 ? 'true' : 'false';
  };

  // ── wire up ────────────────────────────────────────────────────────────────
  window.addEventListener('scroll', onWindowScroll, { passive: true });
  window.addEventListener('scrollend', unlock);
  window.addEventListener('resize', publishOffset);
  scroller.addEventListener('click', onClick);
  scroller.addEventListener('pointerdown', pause, { passive: true });
  scroller.addEventListener('touchstart', pause, { passive: true });
  scroller.addEventListener('wheel', pause, { passive: true });
  scroller.addEventListener('scroll', updateEdges, { passive: true });
  const ro = new ResizeObserver(() => {
    publishOffset();
    updateEdges(); // chips added/removed or the viewport rotated
  });
  ro.observe(stickyEl);
  ro.observe(scroller);
  if (scroller.firstElementChild) ro.observe(scroller.firstElementChild);

  publishOffset();
  updateEdges();
  const first = detectActive();
  if (first) setActive(first, true, true);

  return {
    jumpTo: (id) => jumpTo(id),
    refresh: () => {
      if (!locked) onWindowScroll();
    },
    destroy() {
      destroyed = true;
      window.removeEventListener('scroll', onWindowScroll);
      window.removeEventListener('scrollend', unlock);
      window.removeEventListener('resize', publishOffset);
      scroller.removeEventListener('click', onClick);
      scroller.removeEventListener('pointerdown', pause);
      scroller.removeEventListener('touchstart', pause);
      scroller.removeEventListener('wheel', pause);
      scroller.removeEventListener('scroll', updateEdges);
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      clearTimeout(hardTimer);
      clearTimeout(recenterTimer);
    },
  };
}
