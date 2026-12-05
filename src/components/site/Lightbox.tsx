"use client";

import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
  type TouchEvent,
} from "react";

export interface LightboxItem {
  id: string;
  src: string;
  alt: string;
  caption?: string | null;
}

export interface LightboxProps {
  items: ReadonlyArray<LightboxItem>;
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  renderDetails?: (item: LightboxItem, index: number) => ReactNode;
  finalFocusRef?: RefObject<HTMLElement | null>;
  label?: string;
}

const SWIPE_THRESHOLD_PX = 40;

export function Lightbox({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
  renderDetails,
  finalFocusRef,
  label = "Photo viewer",
}: LightboxProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const isOpen =
    activeIndex !== null &&
    items.length > 0 &&
    activeIndex >= 0 &&
    activeIndex < items.length;

  const currentIndex = isOpen ? activeIndex : 0;
  const currentItem = isOpen ? items[currentIndex] : null;
  const hasMultiple = items.length > 1;

  const goPrevious = useCallback(() => {
    if (!isOpen || !hasMultiple) return;
    onChangeIndex((currentIndex - 1 + items.length) % items.length);
  }, [currentIndex, hasMultiple, isOpen, items.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (!isOpen || !hasMultiple) return;
    onChangeIndex((currentIndex + 1) % items.length);
  }, [currentIndex, hasMultiple, isOpen, items.length, onChangeIndex]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [goNext, goPrevious, isOpen]);

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !hasMultiple || event.changedTouches.length === 0) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    if (
      Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.2
    ) {
      if (deltaX < 0) {
        goNext();
      } else {
        goPrevious();
      }
    }
  }

  function handleTouchCancel() {
    touchStartRef.current = null;
  }

  const detailsPanel =
    currentItem && renderDetails
      ? renderDetails(currentItem, currentIndex)
      : null;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={finalFocusRef ?? true}
        overlayClassName="bg-black/85 supports-backdrop-filter:backdrop-blur-sm"
        className={cn(
          "max-w-[calc(100%-1.5rem)] sm:max-w-5xl lg:max-w-6xl w-full max-h-[92svh] gap-0 rounded-2xl border border-cream/15 bg-forest-deep p-0 text-cream shadow-2xl overflow-hidden flex flex-col",
        )}
      >
        {currentItem && (
          <>
            {/* Top header bar */}
            <div className="flex items-center justify-between gap-4 border-b border-cream/12 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3 min-w-0">
                <DialogTitle className="text-sm font-medium text-cream truncate">
                  {label}
                </DialogTitle>
                <span
                  aria-live="polite"
                  className="rounded-full border border-cream/20 bg-cream/10 px-2.5 py-0.5 font-mono text-xs tabular-nums text-cream/85 shrink-0"
                >
                  {currentIndex + 1} / {items.length}
                </span>
              </div>

              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline-cream"
                    size="icon"
                    aria-label="Close photo viewer"
                  />
                }
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DialogClose>
            </div>

            {/* Body: image stage + optional extensible details panel */}
            <div
              className={cn(
                "flex-1 min-h-0 overflow-y-auto",
                detailsPanel && "lg:grid lg:grid-cols-[1fr_20rem]",
              )}
            >
              <div className="flex flex-col min-w-0">
                <div
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchCancel}
                  className="relative flex items-center justify-center bg-black/40 h-[52svh] sm:h-[64svh] lg:h-[68svh] select-none touch-pan-y"
                >
                  <div className="relative h-full w-full p-2 sm:p-4">
                    <div className="relative h-full w-full">
                      <CloudinaryImage
                        key={currentItem.id}
                        src={currentItem.src}
                        alt={currentItem.alt}
                        fill
                        sizes="(max-width: 1024px) 95vw, 1100px"
                        className="object-contain"
                      />
                    </div>
                  </div>

                  {hasMultiple && (
                    <>
                      <Button
                        type="button"
                        variant="outline-cream"
                        size="icon"
                        onClick={goPrevious}
                        aria-label="Previous photo"
                        className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-forest-deep/80 backdrop-blur-md border-cream/35 hover:bg-forest-deep"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline-cream"
                        size="icon"
                        onClick={goNext}
                        aria-label="Next photo"
                        className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-forest-deep/80 backdrop-blur-md border-cream/35 hover:bg-forest-deep"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </Button>
                    </>
                  )}
                </div>

                {/* Caption & alt text bar */}
                <div className="border-t border-cream/12 px-4 py-3.5 sm:px-6 sm:py-4 space-y-1">
                  {currentItem.caption && (
                    <p className="text-sm sm:text-base font-medium text-cream leading-snug">
                      {currentItem.caption}
                    </p>
                  )}
                  <DialogDescription
                    className={cn(
                      "leading-relaxed",
                      currentItem.caption &&
                        currentItem.caption === currentItem.alt
                        ? "sr-only"
                        : currentItem.caption
                          ? "text-xs sm:text-sm text-cream/75"
                          : "text-sm sm:text-base text-cream/90",
                    )}
                  >
                    {currentItem.alt}
                  </DialogDescription>
                </div>
              </div>

              {detailsPanel && (
                <aside
                  aria-label="Photo details"
                  className="border-t lg:border-t-0 lg:border-l border-cream/12 bg-forest-deep/95 p-4 sm:p-6 overflow-y-auto"
                >
                  {detailsPanel}
                </aside>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
