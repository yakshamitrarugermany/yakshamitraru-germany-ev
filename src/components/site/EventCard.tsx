import { Button } from "@/components/ui/button";
import { formatEventCardArtistsSummary } from "@/lib/events-utils";
import { Calendar, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BrandCard } from "./BrandCard";

export interface EventCardProps {
  title: string;
  yakshaganaTitle?: string | null;
  date: string;
  city: string;
  venue?: string;
  image?: string;
  status?: "upcoming" | "past";
  href?: string;
  artists?: ReadonlyArray<{ name: string }>;
}

export function EventCard({
  title,
  yakshaganaTitle,
  date,
  city,
  venue,
  image,
  status = "upcoming",
  href = "/events",
  artists = [],
}: EventCardProps) {
  const primaryHeading = yakshaganaTitle || title;
  const secondaryHeading = yakshaganaTitle ? title : null;
  const artistsSummary = formatEventCardArtistsSummary(artists);
  const artistsLabel =
    status === "upcoming" ? "Artists performing" : "Artists who performed";

  return (
    <BrandCard variant="forest" interactive className="flex flex-col">
      {image && (
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="block media-zoom relative aspect-16/10"
        >
          <Image src={image} alt="" fill className="object-cover" />
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-t from-forest-deep via-forest-deep/30 to-transparent"
          />
          <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-cream/10 backdrop-blur-md border border-cream/20 px-3 py-1 text-[10px] tracking-[0.28em] uppercase text-cream">
            {status === "upcoming" ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-saffron soft-pulse" />
                Upcoming
              </>
            ) : (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-cream/40" />
                Past
              </>
            )}
          </div>
        </Link>
      )}
      <div className="p-7 flex flex-col gap-5 flex-1">
        <div>
          <Link
            href={href}
            className="hover:text-saffron transition-colors block"
          >
            <h3 className="heading-lg text-cream">{primaryHeading}</h3>
          </Link>
          {secondaryHeading && (
            <p className="mt-1.5 font-serif text-sm text-cream/80">
              {secondaryHeading}
            </p>
          )}
        </div>
        <div className="mt-auto space-y-2 text-sm text-cream/75">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-saffron shrink-0" /> {date}
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-saffron shrink-0" />{" "}
            <span>{[venue, city].filter(Boolean).join(" \u00b7 ")}</span>
          </div>
          {artistsSummary && (
            <div className="pt-1 text-xs text-cream/70">
              <span className="text-saffron/90">{artistsLabel}:</span>{" "}
              {artistsSummary}
            </div>
          )}
        </div>
        <Button
          asChild
          variant="outline-cream"
          size="sm"
          className="self-start mt-2"
        >
          <Link href={href}>View details</Link>
        </Button>
      </div>
    </BrandCard>
  );
}
