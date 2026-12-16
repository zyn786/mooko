'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from 'cn';
import { createCategoryBarSync, type CategoryBarSync, type CategoryBarSyncOptions } from './category-bar-sync';

/**
 * Hook: wires the controller to React.
 *
 *   const bar = useCategoryBarSync(categories[0]?.id, categories.length > 0);
 *   <div ref={bar.stickyRef} className="sticky ...">  // the whole sticky block (search + chips)
 *     <CategoryChipBar categories={categories} onAddCategory={openSheet} {...bar} />
 *   </div>
 *   ...
 *   // after the "Add category" sheet succeeds (the new chip/section may not be rendered yet:
 *   // jumpTo waits up to ~1s for them):
 *   bar.jumpTo(created.id);
 *
 * `enabled`: the bar isn't rendered while the menu has no categories (the page shows its empty
 * state instead), so the controller attaches when it turns true rather than only on mount.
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
  return { scrollerRef, stickyRef, activeId, jumpTo };
}

export type CategoryChip = { id: string; name: string; count: number };

type Props = {
  categories: CategoryChip[];
  activeId?: string;
  onAddCategory: () => void;
  scrollerRef: RefObject<HTMLElement | null>;
  /** Hidden (not unmounted, so the controller keeps its element) while searching. */
  hidden?: boolean;
  /** Not used here (the page's sticky block takes it); accepted so `{...bar}` can be spread. */
  stickyRef?: RefObject<HTMLDivElement | null>;
  /** Not used here; accepted so `{...bar}` can be spread. */
  jumpTo?: (id: string) => void;
};

const chipBase =
  'pressable relative hit-target inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap lg:gap-1.5 lg:px-4 lg:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:h-9';
const chipOn = 'border-brand-black bg-brand-black text-white';
const chipOff = 'bg-white hover:border-brand-black/30';

export function CategoryChipBar({ categories, activeId, onAddCategory, scrollerRef, hidden }: Props) {
  return (
    // The sticky element (stickyRef) is the page's toolbar around this bar: search + chips stick together.
    <div className={cn('relative', hidden && 'hidden')}>
      <nav
        ref={scrollerRef}
        aria-label="Categories"
        // py-1.5 keeps the chips' 44px tap areas inside the scroller (overflow clips them).
        className="group/nav peer -mx-5 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:px-0 lg:py-0.5"
      >
        <ul className="flex w-max gap-1.5 lg:gap-2">
          {categories.map((c) => {
            const on = c.id === activeId;
            return (
              <li key={c.id}>
                <a
                  href={`#category-${c.id}`}
                  data-chip={c.id}
                  aria-current={on ? 'location' : undefined}
                  className={cn(chipBase, on ? chipOn : chipOff, !on && c.count === 0 && 'text-muted-foreground')}
                >
                  {c.name}
                  <span className={`text-[11px] tabular-nums lg:text-xs ${on ? 'text-white/70' : 'text-muted-foreground'}`}>
                    {c.count}
                  </span>
                </a>
              </li>
            );
          })}

          {/* Pinned "+ Category" at every size, so it stays in view however many categories there are.
              The fade fades out at the end of the bar (group-data-[end=true]).
              Phones: sticky stops at the nav's 20px padding (px-5): -end-5 moves the stop to the edge and
              pe-5 adds the gap back; -me-5 gives the same 20px when scrolled to the end. Desktop has no
              side padding, so it pins at the edge. */}
          <li
            data-chip-pinned="true"
            className="sticky -end-5 z-10 -me-5 bg-background pe-5 before:pointer-events-none before:absolute before:inset-y-0 before:end-full before:w-10 before:bg-gradient-to-l before:from-background before:to-transparent before:transition-opacity before:content-[''] group-data-[end=true]/nav:before:opacity-0 lg:end-0 lg:me-0 lg:pe-0 rtl:before:bg-gradient-to-r"
          >
            <button
              type="button"
              aria-label="Add category"
              onClick={onAddCategory}
              className="pressable relative hit-target inline-flex h-8 items-center gap-1 rounded-full border border-brand-black bg-brand-lime px-3 text-[13px] font-semibold whitespace-nowrap text-brand-black transition-colors hover:bg-brand-lime/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:h-9 lg:gap-1.5 lg:px-4 lg:text-sm"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3.5 lg:size-4"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>{' '}
              Category
            </button>
          </li>
        </ul>
      </nav>

      {/* Start-side fade: only while chips are hidden on that side (data-scrolled, set by the controller). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -start-5 z-20 w-8 bg-gradient-to-r from-background to-transparent opacity-0 transition-opacity duration-150 peer-data-[scrolled=true]:opacity-100 rtl:bg-gradient-to-l lg:hidden"
      />
    </div>
  );
}

/**
 * Each category section needs its id and a scroll margin, so plain #hash links and
 * "open in new tab" also land below the sticky bar:
 *
 *   <section id={`category-${c.id}`} className="scroll-mt-[var(--category-offset,0px)]">
 */
