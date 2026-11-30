import { Button } from "@/components/ui/button";
import type { PublicEventItem } from "@/lib/public-events";
import { Calendar, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SectionHeader } from "./Section";

function getBadgeParts(iso: string): { month: string; day: string } {
  const date = new Date(`${iso}T00:00:00.000Z`);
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
  if (!event) {
    return (
      <section className="relative bg-cream section-sm">
        <div className="relative container-page">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 md:gap-8">
            <SectionHeader
              eyebrow="Next Performance"
              title={
                <>
                  Witness <span className="italic">Yakshagana</span> Live
                </>
              }
              lede="Next performance could be in your city! Contact us for an unforgettable evening of traditional dance-theatre under the European sky."
            />
            <div className="flex flex-wrap items-center gap-3 self-start md:self-end shrink-0">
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
        </div>
      </section>
    );
  }

  const badge = getBadgeParts(event.iso);
  const organizerLabel = event.organisedBy || event.organizer;

  return (
    <section className="relative bg-cream section-sm">
      <div className="relative container-page">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 md:gap-8">
          {/* <div className="mb-10 md:mb-14"> */}
          <SectionHeader
            eyebrow="Next Performance"
            title={
              <>
                Witness <span className="italic">Yakshagana</span> Live
              </>
            }
            lede="Join us for an unforgettable evening of traditional dance-theatre under the European sky."
          />
          <div className="flex flex-wrap items-center gap-3 self-start md:self-end shrink-0">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Large image with floating badges */}
          <div className="lg:col-span-8 relative group">
            <div className="media-zoom relative w-full aspect-4/3 md:aspect-16/10 rounded-3xl overflow-hidden shadow-card">
              <Image
                src={event.image}
                alt={event.title}
                fill
                className="object-cover"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 caption-gradient opacity-40"
              />
            </div>

            {/* Floating date badge */}
            <div className="absolute -top-4 -left-2 md:-top-6 md:-left-8 bg-cream border border-border rounded-xl md:rounded-2xl shadow-xl px-3 py-2 md:px-6 md:py-5 text-center z-10">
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
              <div className="absolute top-3 right-3 md:top-auto md:bottom-4 md:left-4 md:right-auto flex items-center gap-1.5 md:gap-3 bg-cream/95 md:bg-black/40 backdrop-blur-md rounded-full px-3 py-1.5 md:pl-2 md:pr-5 md:py-2 text-forest-deep md:text-cream z-10 shadow-[0_8px_16px_-6px_rgba(0,0,0,0.15)] md:shadow-xl border border-border md:border-transparent">
                <MapPin className="h-3.5 w-3.5 text-crimson md:hidden" />
                <span className="hidden md:inline-flex items-center justify-center h-8 w-8 shrink-0 rounded-full bg-saffron text-forest-deep">
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="text-[10px] sm:text-xs font-semibold tracking-wide md:normal-case md:font-normal md:tracking-normal md:text-sm truncate md:whitespace-normal">
                  {event.location}
                </span>
              </div>
            )}
          </div>

          {/* Editorial detail column */}
          <div className="lg:col-span-4 mt-0">
            {organizerLabel && (
              <div className="eyebrow text-crimson">{organizerLabel}</div>
            )}
            <h4 className="mt-3 font-serif italic text-[clamp(2rem,3.5vw,3rem)] leading-tight text-forest-deep/80">
              {event.title}
            </h4>
            {event.yakshaganaTitle && (
              <p className="mt-2 font-serif text-2xl text-forest-deep">
                {event.yakshaganaTitle}
              </p>
            )}
            <dl className="mt-8 space-y-3 text-sm border-t border-border pt-6">
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-forest shrink-0" />
                <dd>{event.date}</dd>
              </div>
              {event.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-forest shrink-0" />
                  <dd>{event.location}</dd>
                </div>
              )}
            </dl>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button asChild variant="forest" size="pill">
                <Link href="/events">View Details</Link>
              </Button>
              <Button asChild variant="outline-ink" size="pill">
                <Link href="/contact?topic=hosting#booking">Reserve Seats</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
