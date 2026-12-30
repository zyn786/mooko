'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createCategoryBarSync, type CategoryBarSync, type CategoryBarSyncOptions } from './category-bar-sync';

/**
 * Hook: wires the category bar controller to React (the guest menu's chip row).
 *
 *   const bar = useCategoryBarSync(categories[0]?.id, categories.length > 0, { sectionId });
 *   <div ref={bar.stickyRef} className="sticky ...">  // the whole sticky block (search + chips)
 *   ...
 *   bar.refresh(); // after a filter hid or showed sections
 *   bar.jumpTo(id); // waits up to ~1s for the section to render
 *
 * `enabled`: the bar isn't rendered while the menu has no categories, so the controller attaches
 * when it turns true rather than only on mount.
 */
export function useCategoryBarSync(
  initialId?: string,
  enabled = true,
  /** Read once when the controller starts (e.g. the guest menu's `menu-<id>` section ids). */
  options?: Pick<CategoryBarSyncOptions, 'sectionId'>,
) {
  const scrollerRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const syncRef = useRef<CategoryBarSync | null>(null);
  const sectionIdRef = useRef(options?.sectionId);
  const [activeId, setActiveId] = useState<string | undefined>(initialId);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!enabled || !scroller) return;
    const sync = createCategoryBarSync({
      scroller,
      stickyEl: stickyRef.current ?? undefined,
      sectionId: sectionIdRef.current,
      onActiveChange: setActiveId,
    });
    syncRef.current = sync;
    return () => {
      sync.destroy();
      syncRef.current = null;
    };
  }, [enabled]);

  const jumpTo = useCallback((id: string) => syncRef.current?.jumpTo(id), []);
  const refresh = useCallback(() => syncRef.current?.refresh(), []);
  return { scrollerRef, stickyRef, activeId, jumpTo, refresh };
}
