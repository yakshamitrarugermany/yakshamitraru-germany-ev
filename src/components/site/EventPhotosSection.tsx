"use client";

import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Lightbox, type LightboxItem } from "@/components/site/Lightbox";
import { SectionHeader } from "@/components/site/Section";
import type { PublicEventPhoto } from "@/lib/public-events";
import { useMemo, useRef, useState } from "react";

interface EventPhotosSectionProps {
  photos: ReadonlyArray<PublicEventPhoto>;
  eventTitle: string;
}

export function EventPhotosSection({
  photos,
  eventTitle,
}: EventPhotosSectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const lightboxItems = useMemo<LightboxItem[]>(
    () =>
      photos.map((photo) => ({
        id: photo.id,
        src: photo.url,
        alt: photo.alt,
        caption: photo.caption,
      })),
    [photos],
  );

  if (photos.length === 0) {
    return null;
  }

  return (
    <section id="photos">
      <div className="container-page">
        <div className="mb-6 md:mb-8">
          <SectionHeader eyebrow="Gallery" title="Photos" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={(event) => {
                lastTriggerRef.current = event.currentTarget;
                setActiveIndex(index);
              }}
              aria-label={
                photo.caption
                  ? `View photo ${index + 1}: ${photo.caption}`
                  : `View photo ${index + 1}: ${photo.alt}`
              }
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xs transition-all duration-300 hover:border-saffron-deep/60 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream cursor-pointer"
            >
              <div className="relative aspect-4/3 w-full overflow-hidden bg-forest-deep/10">
                <CloudinaryImage
                  src={photo.url}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              {photo.caption && (
                <span className="px-3 py-2 text-xs text-ink-soft line-clamp-2">
                  {photo.caption}
                </span>
              )}
            </button>
          ))}
        </div>

        <Lightbox
          items={lightboxItems}
          activeIndex={activeIndex}
          onClose={() => setActiveIndex(null)}
          onChangeIndex={setActiveIndex}
          finalFocusRef={lastTriggerRef}
          label={`${eventTitle} — Photos`}
        />
      </div>
    </section>
  );
}
