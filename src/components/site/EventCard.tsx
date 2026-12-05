import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Button } from "@/components/ui/button";
import { formatEventCardArtistsSummary } from "@/lib/events-utils";
import type { PublicEventItem } from "@/lib/public-events";
import { Calendar, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { BrandCard } from "./BrandCard";

function getUpcomingCardMeta(params: {
  title: string;
  yakshaganaTitle?: string | null;
  description?: string;
  slug?: string;
  status: "upcoming" | "past";
  artists?: ReadonlyArray<{ name: string }>;
}) {
  const primaryHeading = params.yakshaganaTitle || params.title;
  const secondaryHeading = params.yakshaganaTitle ? params.title : null;
  const descriptionExcerpt = (params.description ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const artistsSummary = formatEventCardArtistsSummary(params.artists ?? []);
  const artistsLabel =
    params.status === "upcoming"
      ? "Artists performing"
      : "Artists who performed";
  const enquiryHref = params.slug
    ? `/contact?event=${encodeURIComponent(params.slug)}#booking`
    : "/contact#booking";

  return {
    primaryHeading,
    secondaryHeading,
    descriptionExcerpt,
    artistsSummary,
    artistsLabel,
    enquiryHref,
  };
}

export interface EventCardProps {
  title: string;
  yakshaganaTitle?: string | null;
  date: string;
  location?: string;
  organizer?: string;
  image?: string;
  imageAlt?: string | null;
  status?: "upcoming" | "past";
  href?: string;
  slug?: string;
  reservationUrl?: string | null;
}

export function EventCard({
  title,
  yakshaganaTitle,
  date,
  location,
  organizer,
  image,
  imageAlt,
  status = "upcoming",
  href = "/events",
  slug,
  reservationUrl,
}: EventCardProps) {
  const trimmedYakshagana = yakshaganaTitle?.trim() || "";
  const trimmedTitle = title.trim();
  const combinedHeading = trimmedYakshagana
    ? `${trimmedYakshagana} - ${trimmedTitle}`
    : trimmedTitle;
  const enquiryHref = slug
    ? `/contact?event=${encodeURIComponent(slug)}#booking`
    : "/contact#booking";

  return (
    <BrandCard
      variant="forest"
      interactive
      className="group/card relative flex flex-col has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-saffron has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-cream"
    >
      {image && (
        <div className="relative aspect-16/10 overflow-hidden">
          <CloudinaryImage
            src={image}
            alt={imageAlt?.trim() || combinedHeading}
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover/card:scale-105"
          />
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
        </div>
      )}
      <div className="p-7 flex flex-col gap-5 flex-1">
        <div className="min-w-0">
          <h3 className="font-serif text-[1.85rem] sm:text-[2rem] leading-[1.12] tracking-[-0.02em] text-cream text-pretty break-words">
            <Link
              href={href}
              data-card-link=""
              className="rounded-sm transition-colors group-hover/card:text-saffron focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:z-10"
            >
              {combinedHeading}
            </Link>
          </h3>
        </div>
        <div className="mt-auto space-y-2.5 text-sm text-cream/80">
          <div className="flex items-start gap-2.5">
            <Calendar
              className="h-4 w-4 text-saffron shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{date}</span>
          </div>
          {organizer && (
            <div className="flex items-start gap-2.5">
              <Users
                className="h-4 w-4 text-saffron shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">
                <span className="text-saffron/90 font-medium">Organiser:</span>{" "}
                {organizer}
              </span>
            </div>
          )}
          {location && (
            <div className="flex items-start gap-2.5">
              <MapPin
                className="h-4 w-4 text-saffron shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">
                <span className="text-saffron/90 font-medium">Location:</span>{" "}
                {location}
              </span>
            </div>
          )}
        </div>
        <div className="relative z-20 flex flex-wrap items-center gap-2.5 mt-2">
          {status === "upcoming" ? (
            <>
              <Button asChild variant="saffron" size="sm">
                {reservationUrl ? (
                  <a
                    href={reservationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Reserve seats
                  </a>
                ) : (
                  <Link href={enquiryHref}>Reserve seats</Link>
                )}
              </Button>
              <Button asChild variant="outline-cream" size="sm">
                <Link href={href}>View details</Link>
              </Button>
            </>
          ) : (
            <Button asChild variant="outline-cream" size="sm">
              <Link href={href}>View details</Link>
            </Button>
          )}
        </div>
      </div>
    </BrandCard>
  );
}

export function FeaturedEventCard({ event }: { event: PublicEventItem }) {
  const eventHref = `/events/${event.slug}`;
  const {
    primaryHeading,
    secondaryHeading,
    descriptionExcerpt,
    artistsSummary,
    artistsLabel,
    enquiryHref,
  } = getUpcomingCardMeta({
    title: event.title,
    yakshaganaTitle: event.yakshaganaTitle,
    description: event.description,
    slug: event.slug,
    status: event.status,
    artists: event.artists,
  });

  return (
    <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-stretch">
      <div className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-forest-deep media-zoom">
        <div className="relative aspect-16/11 lg:aspect-4/3">
          <CloudinaryImage
            src={event.image}
            alt={event.coverImageAlt || primaryHeading}
            fill
            sizes="(max-width: 1023px) 100vw, 58vw"
            className="object-cover"
          />
        </div>
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-forest-deep/70 via-transparent to-transparent"
        />
        <div className="absolute top-5 left-5 md:top-6 md:left-6 inline-flex items-center gap-2 rounded-full bg-cream/12 backdrop-blur-md border border-cream/20 px-3 py-1.5 text-[10px] tracking-[0.28em] uppercase text-cream">
          <span className="h-1.5 w-1.5 rounded-full bg-saffron soft-pulse" />
          Next up
        </div>
        <div className="absolute bottom-5 left-5 md:bottom-8 md:left-8 flex items-center text-cream">
          <div className="grid place-items-center h-16 w-16 md:h-20 md:w-20 rounded-2xl bg-cream text-forest-deep shadow-2xl">
            <div className="text-center leading-none">
              <div className="font-mono text-[10px] uppercase text-crimson">
                {new Date(event.iso).toLocaleString("en-GB", {
                  month: "short",
                  timeZone: "UTC",
                })}
              </div>
              <div className="font-serif text-3xl md:text-4xl mt-0.5">
                {new Date(event.iso).getUTCDate()}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="lg:col-span-5 flex flex-col justify-center">
        <div className="group/content relative -mx-3 -my-2 rounded-2xl px-3 py-2 transition-all duration-300 hover:bg-saffron/10 hover:-translate-y-0.5 has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-saffron-deep has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-cream">
          {event.organizer && (
            <div className="eyebrow text-crimson">{event.organizer}</div>
          )}
          <h3 className="mt-4 font-serif text-4xl md:text-5xl leading-[1.05] text-forest-deep text-balance">
            <Link
              href={eventHref}
              data-card-link=""
              className="rounded-sm transition-opacity group-hover/content:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink after:content-[''] after:absolute after:inset-0 after:z-10 after:rounded-2xl"
            >
              {primaryHeading}
            </Link>
          </h3>
          {secondaryHeading && (
            <p className="mt-3 font-serif text-xl text-forest-deep/75">
              {secondaryHeading}
            </p>
          )}
          {descriptionExcerpt && (
            <p className="mt-4 text-sm md:text-base text-ink-soft leading-relaxed line-clamp-2">
              {descriptionExcerpt}
            </p>
          )}
          <div className="mt-6 space-y-2">
            <div className="flex items-center gap-2 text-forest-deep/80">
              <Calendar
                className="h-4 w-4 text-saffron-deep shrink-0"
                aria-hidden="true"
              />
              <span className="font-serif text-lg">
                {event.dateWithWeekday}
              </span>
            </div>
            {event.location && (
              <div className="flex items-center gap-2 text-forest-deep/75">
                <MapPin
                  className="h-4 w-4 text-saffron-deep shrink-0"
                  aria-hidden="true"
                />
                <span className="font-serif text-lg">{event.location}</span>
              </div>
            )}
          </div>
          {artistsSummary && (
            <p className="mt-4 text-sm text-forest-deep/75">
              <span className="font-medium text-forest-deep">
                {artistsLabel}:
              </span>{" "}
              {artistsSummary}
            </p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {event.status === "upcoming" ? (
            <>
              <Button asChild variant="forest" size="lg">
                {event.reservationUrl ? (
                  <a
                    href={event.reservationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Reserve seats
                  </a>
                ) : (
                  <Link href={enquiryHref}>Reserve seats</Link>
                )}
              </Button>
              <Button asChild variant="outline-ink" size="lg">
                <Link href={eventHref}>View details</Link>
              </Button>
            </>
          ) : (
            <Button asChild variant="forest" size="lg">
              <Link href="/contact?topic=hosting">
                Host a performance like this
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
