/* eslint-disable react-hooks/refs, react-hooks/immutability -- Supplied as-is (logic unchanged on
   purpose): it keeps the latest options in a ref written during render, and it styles the DOM element
   it is given (transform, --kb, --vvh). Both are deliberate for a gesture hook. */
/**
 * sheet-mobile.ts: swipe-to-dismiss + keyboard handling for a Radix Dialog that is a
 * bottom sheet on phones (below Tailwind's `sm`).
 *
 *   const [el, setEl] = useState<HTMLElement | null>(null);
 *   useSheetSwipe(el, { onOpenChange, canDismiss: () => !submitting });
 *   useKeyboardInset(el);
 *   <DialogPrimitive.Content ref={setEl} ...>
 *
 * Design rules (they are what keeps it from ever getting stuck):
 *  - The finger owns the sheet 1:1 once it moves 8px down; before that the browser owns the touch.
 *  - Content that scrolls is respected: the sheet only takes over at scrollTop 0, and it can take
 *    over in the middle of a gesture when the content scrolls back to the top.
 *  - Text fields, <select> and [data-no-sheet-swipe] never start a drag. Horizontal swipes
 *    (the quick-pick row) are never taken.
 *  - Every animation is finished by a timer as well as by transitionend, so nothing waits on an
 *    event that may never come.
 *  - A new touch during a spring-back picks the sheet up exactly where it is.
 *  - If the parent refuses to close (canDismiss false, or onOpenChange ignored), the sheet springs
 *    back instead of staying off-screen.
 *  - On dismissal the Radix exit animation is switched off (html[data-sheet-dismissing]) so the sheet
 *    does not jump back to 0 and slide out a second time.
 */
import { useEffect, useRef } from 'react';

const SHEET_QUERY = '(max-width: 639px)'; // Tailwind `sm` and below
const INTENT_PX = 8; // finger travel before we decide who owns the touch
const DISMISS_RATIO = 0.28; // fraction of the sheet height
const DISMISS_VELOCITY = 0.45; // px per ms (a casual flick is 0.8-1.5, a slow drag under 0.2)
const FLICK_MIN_PX = 36; // ignore tiny, fast jitters at finger-lift
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const NO_DRAG = 'input, textarea, select, [contenteditable="true"], [data-no-sheet-swipe]';

export type SheetSwipeOptions = {
  /** Called with false when the swipe closes the sheet. */
  onOpenChange: (open: boolean) => void;
  /** Return false to veto (unsaved changes, request in flight): the sheet springs back. */
  canDismiss?: () => boolean;
  enabled?: boolean;
  /** Overlay to fade while dragging. Default: the shadcn overlay. */
  overlaySelector?: string;
};

type Phase = 'idle' | 'pending' | 'dragging' | 'rejected' | 'settling' | 'closing';
type Sample = { t: number; y: number };

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function useSheetSwipe(el: HTMLElement | null, options: SheetSwipeOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const enabled = options.enabled ?? true;

  useEffect(() => {
    if (!el || !enabled) return;
    const sheet: HTMLElement = el;
    const html = document.documentElement;

    let phase: Phase = 'idle';
    let startX = 0;
    let startY = 0;
    let originY = 0;
    let base = 0; // sheet offset when the finger took over (non-zero when interrupting a spring)
    let offset = 0; // current sheet offset
    let height = 0;
    let scrollEl: HTMLElement | null = null;
    let samples: Sample[] = [];
    let raf = 0;
    let overlay: HTMLElement | null = null;
    let swallowClickUntil = 0;
    let lastTouchAt = -Infinity;
    let mouseActive = false;
    let setAttr = false;
    const timers = new Set<number>();

    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };
    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };

    const findOverlay = () =>
      document.querySelector<HTMLElement>(optionsRef.current.overlaySelector ?? '[data-slot="dialog-overlay"]');

    const currentOffset = () => {
      const m = new DOMMatrixReadOnly(getComputedStyle(sheet).transform);
      return Number.isFinite(m.m42) ? m.m42 : 0;
    };

    const findScrollEl = (target: Element | null): HTMLElement | null => {
      let node: Element | null = target;
      while (node && sheet.contains(node)) {
        if (node instanceof HTMLElement) {
          const oy = getComputedStyle(node).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) return node;
        }
        if (node === sheet) break;
        node = node.parentElement;
      }
      return null;
    };

    const paint = (y: number) => {
      sheet.style.transform = `translate3d(0, ${y}px, 0)`;
      if (overlay && height) overlay.style.opacity = String(1 - clamp(y / height, 0, 1));
    };
    const schedule = (y: number) => {
      offset = y;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          paint(offset);
        });
      }
    };
    const flush = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      paint(offset);
    };

    const clearInline = () => {
      sheet.style.transform = '';
      sheet.style.transition = '';
      sheet.style.willChange = '';
      delete sheet.dataset.dragging;
      if (overlay) {
        overlay.style.opacity = '';
        overlay.style.transition = '';
      }
      overlay = null;
      document.body.style.removeProperty('-webkit-user-select');
      document.body.style.removeProperty('user-select');
      offset = 0;
      base = 0;
    };

    const release = () => {
      if (setAttr) html.removeAttribute('data-sheet-dismissing');
      setAttr = false;
    };

    const toIdle = () => {
      clearTimers();
      clearInline();
      phase = 'idle';
    };

    // ── spring back ──────────────────────────────────────────────────────────
    const springBack = () => {
      phase = 'settling';
      clearTimers();
      const ms = reducedMotion() ? 0 : 320;
      sheet.style.transition = `transform ${ms}ms ${EASE}`;
      sheet.style.transform = 'translate3d(0, 0, 0)';
      if (overlay) {
        overlay.style.transition = `opacity ${ms}ms ease`;
        overlay.style.opacity = '1';
      }
      offset = 0;
      if (ms === 0) toIdle();
      else later(toIdle, ms + 60);
    };

    // ── dismiss ──────────────────────────────────────────────────────────────
    const finishClose = () => {
      later(release, 80);
      later(toIdle, 120);
    };
    const commitClose = () => {
      if (!sheet.isConnected) {
        toIdle();
        return;
      }
      html.setAttribute('data-sheet-dismissing', '');
      setAttr = true;
      optionsRef.current.onOpenChange(false);
      const t0 = performance.now();
      const watch = () => {
        if (!sheet.isConnected || sheet.dataset.state === 'closed') {
          finishClose();
        } else if (performance.now() - t0 > 700) {
          // The parent did not close. Never leave the sheet parked off-screen.
          release();
          phase = 'settling';
          sheet.style.transition = `transform 320ms ${EASE}`;
          sheet.style.transform = 'translate3d(0, 0, 0)';
          if (overlay) {
            overlay.style.transition = 'opacity 320ms ease';
            overlay.style.opacity = '1';
          }
          later(toIdle, 380);
        } else {
          requestAnimationFrame(watch);
        }
      };
      requestAnimationFrame(watch);
    };
    const closeOut = (velocity: number) => {
      phase = 'closing';
      clearTimers();
      const target = height + 24;
      const speed = clamp(velocity, 0.9, 2.5);
      const ms = reducedMotion() ? 0 : clamp((target - offset) / speed, 160, 340);
      sheet.style.transition = `transform ${ms}ms ${EASE}`;
      sheet.style.transform = `translate3d(0, ${target}px, 0)`;
      if (overlay) {
        overlay.style.transition = `opacity ${ms}ms ease`;
        overlay.style.opacity = '0';
      }
      later(commitClose, ms + 30);
    };

    // ── gesture ──────────────────────────────────────────────────────────────
    const velocity = () => {
      const now = performance.now();
      const recent = samples.filter((s) => now - s.t <= 100);
      if (recent.length < 2) return 0;
      const a = recent[0];
      const b = recent[recent.length - 1];
      return b.t === a.t ? 0 : (b.y - a.y) / (b.t - a.t);
    };

    const start = (x: number, y: number, target: Element | null): boolean => {
      if (!window.matchMedia(SHEET_QUERY).matches) return false;
      if (phase === 'closing' || sheet.dataset.state === 'closed') return false;
      // Stale state from a touch whose end event never arrived must never block the next gesture.
      if (phase === 'rejected' || phase === 'pending') phase = 'idle';
      else if (phase === 'dragging') {
        flush();
        springBack();
      }
      const blocked = !!target && !!target.closest(NO_DRAG);
      if (phase === 'settling') {
        if (blocked) return false; // let the spring finish
        // Picked up mid spring-back: continue from exactly where the sheet is.
        const y0 = currentOffset();
        clearTimers();
        sheet.style.transition = 'none';
        sheet.style.transform = `translate3d(0, ${y0}px, 0)`;
        base = y0;
        offset = y0;
      } else {
        if (sheet.getAnimations().some((a) => a instanceof CSSAnimation)) return false; // still sliding in
        base = 0;
        offset = 0;
        if (blocked) {
          phase = 'rejected';
          return false;
        }
      }
      samples = [{ t: performance.now(), y: base }];
      startX = x;
      startY = y;
      originY = y;
      scrollEl = findScrollEl(target);
      phase = 'pending';
      return true;
    };

    const takeOver = (y: number) => {
      phase = 'dragging';
      originY = y;
      height = sheet.offsetHeight;
      overlay = findOverlay();
      sheet.style.transition = 'none';
      sheet.style.willChange = 'transform';
      sheet.dataset.dragging = 'true';
      document.body.style.setProperty('-webkit-user-select', 'none');
      document.body.style.setProperty('user-select', 'none');
      const active = document.activeElement;
      if (active instanceof HTMLElement && sheet.contains(active) && active !== sheet) active.blur(); // close the keyboard
    };

    const move = (x: number, y: number, e: Event): void => {
      if (phase === 'pending') {
        const dx = x - startX;
        const dy = y - startY;
        if (Math.abs(dx) > INTENT_PX && Math.abs(dx) > Math.abs(dy)) {
          phase = 'rejected';
          return;
        }
        if (dy < -INTENT_PX && base === 0) {
          phase = 'rejected';
          return;
        }
        const atTop = !scrollEl || scrollEl.scrollTop <= 0;
        if (dy > INTENT_PX && Math.abs(dy) > Math.abs(dx) && atTop) takeOver(y);
        else return; // let the browser scroll
      }
      if (phase !== 'dragging') return;
      if (e.cancelable) e.preventDefault();
      let raw = base + (y - originY);
      if (raw < 0) {
        base = 0;
        originY = y;
        raw = 0;
      }
      samples.push({ t: performance.now(), y: raw });
      if (samples.length > 12) samples.shift();
      schedule(raw);
    };

    const end = (cancelled: boolean) => {
      if (phase === 'dragging') {
        flush();
        const v = velocity();
        swallowClickUntil = performance.now() + 350;
        const far = offset > height * DISMISS_RATIO && v > -0.3;
        const flick = v > DISMISS_VELOCITY && offset > FLICK_MIN_PX;
        const wants = !cancelled && (far || flick);
        const allowed = optionsRef.current.canDismiss ? optionsRef.current.canDismiss() : true;
        if (wants && allowed) closeOut(v);
        else springBack();
      } else if (phase === 'pending' || phase === 'rejected') {
        // A pending/rejected touch never moved the sheet. If it was an interrupted spring, finish it.
        if (offset !== 0 && base !== 0) springBack();
        else phase = 'idle';
      }
    };

    // ── touch ────────────────────────────────────────────────────────────────
    const onTouchStart = (e: TouchEvent) => {
      lastTouchAt = performance.now();
      if (e.touches.length > 1) {
        if (phase === 'dragging') end(true);
        phase = phase === 'closing' ? 'closing' : phase === 'settling' ? 'settling' : 'rejected';
        return;
      }
      const t = e.touches[0];
      start(t.clientX, t.clientY, e.target as Element | null);
    };
    const onTouchMove = (e: TouchEvent) => {
      lastTouchAt = performance.now();
      if (e.touches.length > 1) {
        if (phase === 'dragging') end(true);
        return;
      }
      const t = e.touches[0];
      move(t.clientX, t.clientY, e);
    };
    const onTouchEnd = () => {
      lastTouchAt = performance.now();
      end(false);
    };
    const onTouchCancel = () => {
      lastTouchAt = performance.now();
      end(true);
    };

    // ── mouse (narrow desktop windows, and the demo) ──────────────────────────
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || performance.now() - lastTouchAt < 600) return;
      if (start(e.clientX, e.clientY, e.target as Element | null)) {
        mouseActive = true;
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (mouseActive) move(e.clientX, e.clientY, e);
    };
    const stopMouse = () => {
      mouseActive = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    const onMouseUp = () => {
      stopMouse();
      end(false);
    };

    // A drag must never end in an accidental click on whatever is under the finger.
    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() < swallowClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onVisibility = () => {
      if (document.hidden && phase === 'dragging') end(true);
    };

    sheet.addEventListener('touchstart', onTouchStart, { passive: true });
    sheet.addEventListener('touchmove', onTouchMove, { passive: false });
    sheet.addEventListener('touchend', onTouchEnd);
    sheet.addEventListener('touchcancel', onTouchCancel);
    sheet.addEventListener('mousedown', onMouseDown);
    sheet.addEventListener('click', onClickCapture, true);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      sheet.removeEventListener('touchstart', onTouchStart);
      sheet.removeEventListener('touchmove', onTouchMove);
      sheet.removeEventListener('touchend', onTouchEnd);
      sheet.removeEventListener('touchcancel', onTouchCancel);
      sheet.removeEventListener('mousedown', onMouseDown);
      sheet.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('visibilitychange', onVisibility);
      stopMouse();
      if (raf) cancelAnimationFrame(raf);
      clearTimers();
      clearInline();
      // The attribute must never outlive the sheet, or the next open would have no animation.
      later(release, 120);
      window.setTimeout(release, 160);
    };
  }, [el, enabled]);
}

/**
 * Keeps the sheet above the on-screen keyboard. Mobile browsers shrink only the *visual* viewport
 * when the keyboard opens, so a `position: fixed; bottom: 0` sheet ends up behind it.
 * Sets --kb (keyboard height) and --vvh (visible height) on the element and data-keyboard="open|closed".
 * Use: `max-sm:bottom-[var(--kb,0px)] max-sm:max-h-[calc(var(--vvh,100dvh)-0.75rem-env(safe-area-inset-top))]`.
 */
export function useKeyboardInset(el: HTMLElement | null, enabled = true) {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!el || !vv || !enabled) return;
    const target: HTMLElement = el;
    const viewport: VisualViewport = vv;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const inset = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
      target.style.setProperty('--kb', `${inset}px`);
      target.style.setProperty('--vvh', `${Math.round(viewport.height)}px`);
      target.dataset.keyboard = inset > 80 ? 'open' : 'closed';
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    return () => {
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      if (raf) cancelAnimationFrame(raf);
      target.style.removeProperty('--kb');
      target.style.removeProperty('--vvh');
      delete target.dataset.keyboard;
    };
  }, [el, enabled]);
}
