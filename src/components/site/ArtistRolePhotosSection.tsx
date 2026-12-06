"use client";

import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Lightbox, type LightboxItem } from "@/components/site/Lightbox";
import { SectionHeader } from "@/components/site/Section";
import type { PublicArtistRolePhoto } from "@/lib/public-artists";
import { useMemo, useRef, useState } from "react";

interface ArtistRolePhotosSectionProps {
  photos: ReadonlyArray<PublicArtistRolePhoto>;
  artistName: string;
}

export function ArtistRolePhotosSection({
  photos,
  artistName,
}: ArtistRolePhotosSectionProps) {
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
    <section id="role-photos" className="container-page">
      <div className="mb-6 md:mb-8">
        <SectionHeader
          eyebrow="In character"
          title={
            <>
              Role <span className="italic">photos</span>
            </>
          }
        />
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
            aria-label={`View role photo: ${photo.caption}`}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xs transition-all duration-300 motion-reduce:transition-none hover:border-saffron-deep/60 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream cursor-pointer"
          >
            <div className="relative aspect-4/5 w-full overflow-hidden bg-forest-deep/10">
              <CloudinaryImage
                src={photo.url}
                alt={photo.alt}
                fill
                sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                className="object-cover object-top transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105 motion-reduce:group-hover:scale-100"
              />
            </div>
            <div className="px-3.5 py-3 space-y-0.5">
              {photo.role && (
                <p className="font-serif text-base sm:text-lg leading-snug text-forest-deep line-clamp-1">
                  {photo.role}
                </p>
              )}
              <p className="text-xs text-ink-soft line-clamp-2 leading-relaxed">
                {photo.eventTitle}
              </p>
            </div>
          </button>
        ))}
      </div>

      <Lightbox
        items={lightboxItems}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={setActiveIndex}
        finalFocusRef={lastTriggerRef}
        label={`${artistName} — Role photos`}
      />
    </section>
  );
}
