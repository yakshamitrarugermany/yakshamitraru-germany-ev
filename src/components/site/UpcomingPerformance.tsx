import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { Button } from "@/components/ui/button";
import type { PublicEventItem } from "@/lib/public-events";
import { Calendar, MapPin } from "lucide-react";
import Link from "next/link";
import { SectionHeader } from "./Section";

function getBadgeParts(iso: string): { month: string; day: string } {
  const date = iso.includes("T")
    ? new Date(iso)
    : new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return { month: "", day: "" };
  }
  return {
    month: date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }),
    day: String(date.getUTCDate()),
  };
}

export function UpcomingPerformance({
  event,
}: {
  event: PublicEventItem | null;
}) {
  const badge = event ? getBadgeParts(event.iso) : null;
  const organizerLabel = event ? event.organisedBy || event.organizer : "";
  const eventHref = event ? `/events/${event.slug}` : "";
  const enquiryHref = event
    ? `/contact?event=${encodeURIComponent(event.slug)}#booking`
    : "";
  const lede = event
    ? "Join us for an unforgettable evening of traditional dance-theatre under the European sky."
    : "Next performance could be in your city! Contact us for an unforgettable evening of traditional dance-theatre under the European sky.";

  return (
    <section className="relative bg-cream section-sm">
      <div className="relative container-page">
        <div className="grid grid-cols-1 md:grid-cols-12 md:items-end gap-6 md:gap-8">
          <div className="md:col-span-7">
            <SectionHeader
              eyebrow="Next Performance"
              title={
                <>
                  Witness <span className="italic">Yakshagana</span> Live
                </>
              }
              lede={lede}
            />
          </div>
          <div className="md:col-span-5 flex flex-wrap items-center gap-3 md:justify-end">
            <Button asChild variant="forest" size="pill">
              <Link href="/events">View all events</Link>
            </Button>
            <Button asChild variant="outline-ink" size="pill">
              <Link href="/contact?topic=hosting#booking">
                Host in your city
              </Link>
            </Button>
          </div>
        </div>

        {event && badge && (
          <article className="mt-8 rounded-3xl pt-5 pb-2 px-3 sm:px-4 md:pt-7 md:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10 lg:gap-10 items-center">
              {/* Large image with floating badges — separate hover effect, not clickable */}
              <div className="lg:col-span-8 relative">
                <div className="media-zoom relative w-full aspect-4/3 md:aspect-16/10 rounded-3xl overflow-hidden shadow-card">
                  <CloudinaryImage
                    src={event.image}
                    alt={event.coverImageAlt || event.title}
                    fill
                    sizes="(max-width: 1023px) 100vw, 66vw"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 caption-gradient opacity-40"
                  />
                </div>

                {/* Floating date badge — negative offset stays inside the card safe padding */}
                <div className="absolute -top-4 -left-2 md:-top-6 md:-left-5 bg-cream border border-border rounded-xl md:rounded-2xl shadow-xl px-3 py-2 md:px-6 md:py-5 text-center z-10">
                  {/* Desktop version */}
                  {badge.month && (
                    <div className="hidden md:block eyebrow text-crimson text-[10px]">
                      {badge.month}
                    </div>
                  )}
                  {badge.day && (
                    <div className="hidden md:block font-serif text-5xl md:text-6xl leading-none text-forest-deep mt-1">
                      {badge.day}
                    </div>
                  )}
                  <div className="hidden md:block mt-2 eyebrow text-ink-soft/80 text-[9px]">
                    {event.date}
                  </div>

                  {/* Mobile version */}
                  <div className="md:hidden flex flex-col items-center justify-center font-sans text-forest-deep leading-tight">
                    <div className="text-[13px] font-bold tracking-wide whitespace-nowrap">
                      {event.date}
                    </div>
                  </div>
                </div>

                {/* Floating location chip */}
                {event.location && (
                  <div className="absolute bottom-3 left-3 md:bottom-4 md:left-4 flex items-center gap-1.5 md:gap-3 bg-cream/95 md:bg-black/40 backdrop-blur-md rounded-full px-3 py-1.5 md:pl-2 md:pr-5 md:py-2 text-forest-deep md:text-cream z-10 shadow-[0_8px_16px_-6px_rgba(0,0,0,0.15)] md:shadow-xl border border-border md:border-transparent max-w-[calc(100%-1.5rem)]">
                    <MapPin
                      className="h-3.5 w-3.5 text-crimson md:hidden shrink-0"
                      aria-hidden="true"
                    />
                    <span className="hidden md:inline-flex items-center justify-center h-8 w-8 shrink-0 rounded-full bg-saffron text-forest-deep">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] sm:text-xs font-semibold tracking-wide md:normal-case md:font-normal md:tracking-normal md:text-sm truncate md:whitespace-normal">
                      {event.location}
                    </span>
                  </div>
                )}
              </div>

              {/* Editorial detail column */}
              <div className="lg:col-span-4 mt-0">
                {/* Clickable content area — separate hover effect, buttons excluded */}
                <div className="group/content relative -mx-3 -my-2 rounded-2xl px-3 py-2 transition-all duration-300 hover:bg-saffron/10 hover:-translate-y-0.5 has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-saffron-deep has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-cream">
                  {organizerLabel && (
                    <div className="eyebrow text-crimson">{organizerLabel}</div>
                  )}
                  <h3 className="mt-3 font-serif italic text-[clamp(2rem,3.5vw,3rem)] leading-tight text-forest-deep/80">
                    <Link
                      href={eventHref}
                      data-card-link=""
                      className="rounded-sm transition-colors group-hover/content:text-forest-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink after:content-[''] after:absolute after:inset-0 after:z-10 after:rounded-2xl"
                    >
                      {event.title}
                    </Link>
                  </h3>
                  {event.yakshaganaTitle && (
                    <p className="mt-2 font-serif text-2xl text-forest-deep">
                      {event.yakshaganaTitle}
                    </p>
                  )}
                  <dl className="mt-8 space-y-3 text-sm border-t border-border pt-6 transition-colors group-hover/content:border-saffron-deep/40">
                    <div className="flex items-center gap-3">
                      <Calendar
                        className="h-4 w-4 text-forest shrink-0"
                        aria-hidden="true"
                      />
                      <dd>{event.date}</dd>
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-3">
                        <MapPin
                          className="h-4 w-4 text-forest shrink-0"
                          aria-hidden="true"
                        />
                        <dd>{event.location}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Event action buttons — outside clickable content container */}
                <div className="mt-10 flex flex-wrap lg:flex-nowrap items-center gap-3 lg:gap-2.5 xl:gap-3">
                  <Button
                    asChild
                    variant="forest"
                    size="pill"
                    className="lg:px-4 xl:px-7"
                  >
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
                  <Button
                    asChild
                    variant="outline-ink"
                    size="pill"
                    className="lg:px-4 xl:px-7"
                  >
                    <Link href={eventHref}>View details</Link>
                  </Button>
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
