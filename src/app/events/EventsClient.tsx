"use client";

import { BookSection } from "@/components/site/BookSection";
import { BrandCard } from "@/components/site/BrandCard";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { EmptyState } from "@/components/site/EmptyState";
import { EventCard, FeaturedEventCard } from "@/components/site/EventCard";
import { FilterSelect } from "@/components/site/FilterSelect";
import { PageHero } from "@/components/site/PageHero";
import {
  Section,
  SectionHeader,
  SectionSeparator,
} from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import type { EventType } from "@/generated/prisma/enums";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPE_VALUES,
  formatEventCardArtistsSummary,
} from "@/lib/events-utils";
import type {
  PublicEventItem,
  PublicEventsWhen,
  UpcomingEventOption,
} from "@/lib/public-events";
import { Calendar, Filter, MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const WHEN_OPTIONS = ["All events", "Upcoming", "Past"] as const;
const WHEN_LABEL_TO_VALUE: Record<
  (typeof WHEN_OPTIONS)[number],
  PublicEventsWhen
> = {
  "All events": "all",
  Upcoming: "upcoming",
  Past: "past",
};
const WHEN_VALUE_TO_LABEL: Record<
  PublicEventsWhen,
  (typeof WHEN_OPTIONS)[number]
> = {
  all: "All events",
  upcoming: "Upcoming",
  past: "Past",
};

const PAST_EVENTS_STEP = 12;
const ALL_TYPES_LABEL = "All types";
const TYPE_OPTIONS = [
  ALL_TYPES_LABEL,
  ...EVENT_TYPE_VALUES.map((value) => EVENT_TYPE_LABELS[value]),
] as const;

const LABEL_TO_EVENT_TYPE = Object.fromEntries(
  EVENT_TYPE_VALUES.map((value) => [EVENT_TYPE_LABELS[value], value]),
) as Record<string, EventType>;

interface EventsClientProps {
  upcomingEvents: PublicEventItem[];
  pastEvents: PublicEventItem[];
  totalPastCount: number;
  pastLimit: number;
  when: PublicEventsWhen;
  type?: EventType;
  enquiryEventOptions?: UpcomingEventOption[];
}

export default function EventsClient({
  upcomingEvents,
  pastEvents,
  totalPastCount,
  pastLimit,
  when,
  type,
  enquiryEventOptions = [],
}: EventsClientProps) {
  const router = useRouter();
  const showUpcoming = when === "all" || when === "upcoming";
  const showPast = when === "all" || when === "past";
  const [featured, ...restUpcoming] = showUpcoming ? upcomingEvents : [];

  const whenLabel = WHEN_VALUE_TO_LABEL[when];
  const typeLabel = type ? EVENT_TYPE_LABELS[type] : ALL_TYPES_LABEL;

  function buildEventsHref(
    nextWhen: PublicEventsWhen,
    nextType?: EventType,
    nextPastLimit?: number,
  ) {
    const params = new URLSearchParams();
    params.set("when", nextWhen);
    if (nextType) {
      params.set("type", nextType);
    }
    if (nextPastLimit && nextPastLimit > PAST_EVENTS_STEP) {
      params.set("past", String(nextPastLimit));
    }
    const qs = params.toString();
    return qs ? `/events?${qs}` : "/events";
  }

  function updateFilters(nextWhen: PublicEventsWhen, nextType?: EventType) {
    router.push(buildEventsHref(nextWhen, nextType), { scroll: false });
  }

  const hasMorePast = pastEvents.length < totalPastCount;
  const showMorePastHref = buildEventsHref(
    when,
    type,
    pastLimit + PAST_EVENTS_STEP,
  );

  const filterControls = (
    <div className="flex flex-wrap items-center gap-3">
      <FilterSelect
        label="Filter by timeframe"
        icon={<Calendar className="h-4 w-4" />}
        variant="filled"
        value={whenLabel}
        options={WHEN_OPTIONS}
        onChange={(label) => {
          const nextWhen =
            WHEN_LABEL_TO_VALUE[label as (typeof WHEN_OPTIONS)[number]] ??
            "all";
          updateFilters(nextWhen, type);
        }}
      />
      <FilterSelect
        label="Filter by event type"
        icon={<Filter className="h-4 w-4" />}
        variant="filled"
        value={typeLabel}
        options={TYPE_OPTIONS}
        onChange={(label) => {
          updateFilters(
            when,
            label === ALL_TYPES_LABEL ? undefined : LABEL_TO_EVENT_TYPE[label],
          );
        }}
      />
    </div>
  );

  return (
    <>
      <main>
        <EventsHero />

        <section id="yaksha-sankranthi" className="my-6 md:my-8">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-2xl bg-forest-deep text-cream px-5 py-8 md:px-8 md:py-10">
              <SectionHeader
                eyebrow="Annual Festival"
                title={
                  <>
                    Yaksha <em className="italic font-light">Sankranthi</em>.
                  </>
                }
                lede={
                  <p className="lg:text-lg text-justify leading-relaxed">
                    The concept of Yaksha Sankranthi is a brainchild of Apurva
                    Beleyur which was introduced in German Theater in Frankfurt,
                    Germany in 2024. <br />
                    <br />
                    Under the Yakshamitraru Germany banner, the team celebrates
                    the spirit of Yakshagana every January with the event
                    “Yaksha Sankranthi”, bringing traditional performances,
                    providing unique opportunity and stage to the Yakshamitraru
                    to unveil their own artistic capabilities in full length.
                    <br />
                    <br />
                    Yakshamitraru Germany also identifies, promotes and honours
                    artists and those who promote Indian art forms across Europe
                    through Yaksha Mitra Award.
                    <br />
                    <br /> Yaksha Sankranthi events have become so popular among
                    various communities, that each Yaksha Sankranthi event is
                    being sold out even before the event date.
                  </p>
                }
                align="center"
                className="w-full text-cream [&_.eyebrow]:justify-center [&_.eyebrow]:text-saffron [&_.hairline]:bg-saffron [&_.lede]:max-w-none [&_.lede]:text-left [&_.lede]:text-cream/80"
              />
            </div>
          </div>
        </section>

        {showUpcoming && (
          <Section tone="cream" id="upcoming">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-12 md:mb-16">
              <SectionHeader
                eyebrow="Upcoming"
                title={
                  <>
                    Upcoming <span className="italic">events</span>
                  </>
                }
                lede="Programmed with theatres, universities and festival partners across Europe."
              />
              {filterControls}
            </div>
            {upcomingEvents.length === 0 ? (
              <EmptyState
                title={
                  type
                    ? `No upcoming ${EVENT_TYPE_LABELS[type].toLowerCase()} events right now.`
                    : "No upcoming events right now."
                }
                description={
                  when === "upcoming"
                    ? "New dates will be announced soon, or browse our past performances."
                    : "New dates will be announced soon."
                }
                action={
                  <Button asChild variant="forest" size="lg">
                    <Link href="/contact?topic=hosting#booking">
                      Host in your city
                    </Link>
                  </Button>
                }
              />
            ) : (
              <>
                {featured && <FeaturedEventCard event={featured} />}
                {restUpcoming.length > 0 && (
                  <div className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {restUpcoming.map((e) => (
                      <EventCard
                        key={e.slug}
                        href={`/events/${e.slug}`}
                        slug={e.slug}
                        title={e.title}
                        yakshaganaTitle={e.yakshaganaTitle}
                        date={e.dateWithWeekday}
                        location={e.location || undefined}
                        organizer={e.organisedBy || e.organizer || undefined}
                        image={e.image}
                        imageAlt={e.coverImageAlt}
                        status={e.status}
                        reservationUrl={e.reservationUrl}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </Section>
        )}

        {showPast && (
          <Section tone="muted" id="past">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-12 md:mb-16">
              <SectionHeader
                eyebrow="Past"
                title={
                  <>
                    Past <span className="italic">events</span>
                  </>
                }
                lede="A record of previous tours — from chamber sets in museums to full productions on European main stages."
              />
              {!showUpcoming && filterControls}
            </div>
            {pastEvents.length === 0 ? (
              <EmptyState
                title={
                  type
                    ? `No past ${EVENT_TYPE_LABELS[type].toLowerCase()} events listed.`
                    : "No past events listed."
                }
                description="Previous performances will appear here."
              />
            ) : (
              <>
                <ol className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">
                  {pastEvents.map((e) => (
                    <PastRow key={e.slug} event={e} />
                  ))}
                </ol>
                {hasMorePast && (
                  <div className="mt-10 flex justify-center">
                    <Button asChild variant="outline-ink" size="lg">
                      <Link href={showMorePastHref} scroll={false}>
                        Show more
                      </Link>
                    </Button>
                  </div>
                )}
              </>
            )}
          </Section>
        )}

        {showUpcoming && <TourMap events={upcomingEvents} />}

        <SectionSeparator />
        <BookSection upcomingEvents={enquiryEventOptions} />
        <SectionSeparator />
      </main>
    </>
  );
}

function EventsHero() {
  return (
    <PageHero
      padY="tall"
      eyebrow="Events & Tour"
      title={
        <>
          Where the{" "}
          <em className="italic font-light text-saffron">Yakshagana</em>
          <br />
          meets Europe.
        </>
      }
      lede="Every performance is programmed with a European host — a theatre, a museum, a festival. Browse the season, revisit the archive, or map our tour across the continent."
    />
  );
}

function PastRow({ event }: { event: PublicEventItem }) {
  const primaryHeading = event.yakshaganaTitle || event.title;
  const secondaryHeading = event.yakshaganaTitle ? event.title : null;
  const artistsSummary = formatEventCardArtistsSummary(event.artists);
  const cityDisplay = event.city || event.location;

  return (
    <li className="list-none">
      <article className="group relative flex flex-row items-stretch overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-300 hover:border-saffron-deep/60 hover-lift has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-ink has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-secondary">
        <div className="relative w-28 sm:w-32 md:w-[40%] lg:w-[42%] shrink-0 self-stretch aspect-4/5 sm:aspect-square md:aspect-auto md:min-h-48 lg:min-h-52 overflow-hidden bg-forest-deep/10">
          <CloudinaryImage
            src={event.image}
            alt={event.coverImageAlt || primaryHeading}
            fill
            sizes="(max-width: 639px) 112px, (max-width: 767px) 128px, (max-width: 1023px) 40vw, 22vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex-1 min-w-0 p-4 sm:p-5 md:p-6 flex flex-col justify-center">
          <div className="font-mono text-xs text-ink-soft tabular-nums">
            {event.date}
          </div>
          <h3 className="mt-1.5 font-serif text-xl sm:text-2xl leading-tight text-forest-deep text-balance">
            <Link
              href={`/events/${event.slug}`}
              data-card-link=""
              className="rounded-sm transition-colors group-hover:text-forest focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:z-10"
            >
              {primaryHeading}
            </Link>
          </h3>
          {secondaryHeading && (
            <p className="mt-1 font-serif text-sm sm:text-base text-forest-deep/85 leading-snug line-clamp-2">
              {secondaryHeading}
            </p>
          )}
          <div className="mt-3 space-y-1 text-xs sm:text-sm text-ink-soft">
            {event.organizer && (
              <div className="font-medium text-forest-deep/85 truncate">
                {event.organizer}
              </div>
            )}
            {cityDisplay && (
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin
                  className="h-3.5 w-3.5 text-saffron-deep shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{cityDisplay}</span>
              </div>
            )}
          </div>
          {artistsSummary && (
            <p className="mt-2.5 text-xs text-ink-soft line-clamp-1">
              <span className="font-medium text-forest-deep">
                Artists who performed:
              </span>{" "}
              {artistsSummary}
            </p>
          )}
        </div>
      </article>
    </li>
  );
}

const CITY_COORDS: Record<string, { x: number; y: number }> = {
  "Bonn-Lengsdorf": { x: 465, y: 245 },
  Helsinki: { x: 605, y: 155 },
};

function TourMap({ events }: { events: PublicEventItem[] }) {
  const points = events
    .map((e) => ({ ...e, coords: CITY_COORDS[e.city] }))
    .filter((e) => e.coords);

  return (
    <Section tone="forest" id="map">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-12 md:mb-16">
        <div className="max-w-2xl">
          <div className="eyebrow text-saffron flex items-center gap-3">
            <span className="hairline bg-saffron" />
            <span>Tour Map</span>
          </div>
          <h2 className="display-2 mt-5 text-cream">
            The season, <span className="italic text-saffron">plotted.</span>
          </h2>
          <p className="lede mt-6 text-cream/75">
            Each mark is a confirmed 2026 date. Cities appear as we announce
            them.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm text-cream/80 min-w-0">
          {points.slice(0, 6).map((p) => (
            <div key={p.slug} className="flex items-baseline gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-saffron shrink-0 -translate-y-0.5" />
              <span className="font-serif text-cream truncate">{p.city}</span>
              <span className="ml-auto font-mono text-xs text-cream/50 tabular-nums">
                {p.date}
              </span>
            </div>
          ))}
        </div>
      </div>

      <BrandCard variant="glass" className="p-4 md:p-8">
        <div className="relative w-full overflow-hidden rounded-2xl bg-forest-deep/60 ring-1 ring-cream/10">
          <svg
            viewBox="350 140 320 260"
            className="w-full h-auto"
            role="img"
            aria-label="Tour map across Europe"
          >
            <defs>
              <radialGradient id="pulse" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor="var(--saffron)"
                  stopOpacity="0.6"
                />
                <stop
                  offset="100%"
                  stopColor="var(--saffron)"
                  stopOpacity="0"
                />
              </radialGradient>
              <pattern
                id="grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="color-mix(in oklab, var(--cream) 8%, transparent)"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect x="350" y="140" width="320" height="260" fill="url(#grid)" />
            <path
              d="M 380 170 Q 410 155 445 170 T 520 165 Q 560 160 600 175 Q 640 190 655 220 Q 660 260 640 295 Q 620 330 600 345 Q 570 365 545 370 Q 510 380 480 375 Q 445 380 420 365 Q 390 350 375 320 Q 365 285 370 250 Q 372 210 380 170 Z"
              fill="color-mix(in oklab, var(--cream) 6%, transparent)"
              stroke="color-mix(in oklab, var(--cream) 22%, transparent)"
              strokeWidth="0.8"
            />
            {points.map((p) => (
              <g key={p.slug}>
                <circle
                  cx={p.coords.x}
                  cy={p.coords.y}
                  r="14"
                  fill="url(#pulse)"
                />
                <circle
                  cx={p.coords.x}
                  cy={p.coords.y}
                  r="4"
                  fill="var(--saffron)"
                />
                <text
                  x={p.coords.x + 8}
                  y={p.coords.y - 6}
                  fill="var(--cream)"
                  fontSize="7"
                  fontFamily="monospace"
                >
                  {p.city}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-cream/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-saffron" />
            <span>Confirmed 2026 date</span>
          </div>
          <Button asChild variant="outline-cream" size="sm">
            <Link href="/contact#booking">Bring us to your city</Link>
          </Button>
        </div>
      </BrandCard>
    </Section>
  );
}
