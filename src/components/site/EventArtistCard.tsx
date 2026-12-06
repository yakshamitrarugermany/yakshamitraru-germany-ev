"use client";

import { BrandCard } from "@/components/site/BrandCard";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { getArtistInitials } from "@/lib/artists-utils";
import { getDefaultArtistImageAlt } from "@/lib/cloudinary-utils";
import type { EventArtistItem } from "@/lib/events-utils";
import { cn } from "@/lib/utils";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface EventArtistCardProps {
  artist: EventArtistItem;
}

export function EventArtistCard({ artist }: EventArtistCardProps) {
  const [showRolePhoto, setShowRolePhoto] = useState(false);

  const realPhotoUrl = artist.artistPhotoUrl?.trim() || null;
  const realPhotoAlt = artist.artistPhotoAlt?.trim() || artist.name;

  const rolePhotoUrl = artist.rolePhotoUrl?.trim() || null;
  const rolePhotoAlt =
    artist.rolePhotoAlt?.trim() ||
    getDefaultArtistImageAlt(artist.name, artist.role);

  const hasRolePhoto = Boolean(rolePhotoUrl);
  const artistHref = artist.artistSlug
    ? `/artists/${encodeURIComponent(artist.artistSlug)}`
    : null;
  const initials = getArtistInitials(artist.name);

  return (
    <BrandCard
      variant="outline"
      interactive={Boolean(artistHref)}
      className={cn(
        "group/card relative p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4",
        artistHref &&
          "transition-colors hover:border-saffron-deep/60 has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-saffron has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-cream",
      )}
    >
      {/* Portrait with optional flip to role photo */}
      <div className="artist-flip-scene relative h-24 w-24 sm:h-28 sm:w-28 shrink-0">
        <div
          className="artist-flip-inner"
          data-flipped={showRolePhoto ? "true" : "false"}
        >
          {/* Front face: real photo or initials placeholder */}
          <div
            className="artist-flip-face artist-flip-face-front overflow-hidden rounded-xl border border-forest-deep/10 bg-secondary"
            data-flipped={showRolePhoto ? "true" : "false"}
            aria-hidden={showRolePhoto || undefined}
          >
            {realPhotoUrl ? (
              <CloudinaryImage
                src={realPhotoUrl}
                alt={realPhotoAlt}
                fill
                sizes="112px"
                className="object-cover object-top"
              />
            ) : (
              <div
                aria-hidden="true"
                className="grid h-full w-full place-items-center bg-secondary font-serif text-2xl sm:text-3xl font-medium tracking-wide text-forest-deep"
              >
                {initials}
              </div>
            )}
          </div>

          {/* Back face: event role photo (only when present) */}
          {rolePhotoUrl && (
            <div
              className="artist-flip-face artist-flip-face-back overflow-hidden rounded-xl border border-saffron-deep/40 bg-secondary"
              data-flipped={showRolePhoto ? "true" : "false"}
              aria-hidden={!showRolePhoto || undefined}
            >
              <CloudinaryImage
                src={rolePhotoUrl}
                alt={rolePhotoAlt}
                fill
                sizes="112px"
                className="object-cover object-top"
              />
            </div>
          )}
        </div>
      </div>

      {/* Text area + optional flip button */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="font-serif text-xl sm:text-2xl leading-snug text-forest-deep break-words">
            {artistHref ? (
              <Link
                href={artistHref}
                data-card-link=""
                className="rounded-sm transition-colors group-hover/card:text-crimson focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:z-10"
              >
                {artist.name}
              </Link>
            ) : (
              artist.name
            )}
          </div>

          {artistHref && (
            <ArrowUpRight
              aria-hidden="true"
              className="mt-1 h-4 w-4 shrink-0 text-forest-deep/45 transition-all duration-200 motion-reduce:transition-none group-hover/card:text-crimson group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 motion-reduce:group-hover/card:translate-x-0 motion-reduce:group-hover/card:translate-y-0"
            />
          )}
        </div>

        {artist.role && (
          <div className="mt-1 text-sm text-ink-soft leading-relaxed break-words">
            {artist.role}
          </div>
        )}

        {hasRolePhoto && (
          <div className="mt-3">
            <button
              type="button"
              aria-pressed={showRolePhoto}
              aria-label={
                showRolePhoto
                  ? `Show real photo of ${artist.name}`
                  : `Show role photo of ${artist.name} for this event`
              }
              onClick={(event) => {
                event.stopPropagation();
                setShowRolePhoto((prev) => !prev);
              }}
              className="relative z-20 inline-flex items-center gap-1.5 rounded-full border border-forest-deep/20 bg-cream px-3 py-1 text-xs font-medium text-forest-deep shadow-2xs transition-colors hover:border-saffron-deep hover:bg-saffron/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream cursor-pointer"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-saffron-deep transition-transform duration-300 motion-reduce:transition-none",
                  showRolePhoto && "rotate-180 motion-reduce:rotate-0",
                )}
              />
              <span>{showRolePhoto ? "Real photo" : "Role photo"}</span>
            </button>
          </div>
        )}
      </div>
    </BrandCard>
  );
}
