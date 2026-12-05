import { BrandCard } from "@/components/site/BrandCard";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { EventPhotosSection } from "@/components/site/EventPhotosSection";
import { EventVideosSection } from "@/components/site/EventVideosSection";
import {
  Section,
  SectionHeader,
  SectionSeparator,
} from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { ARTISTS } from "@/data/artists";
import { getDefaultArtistImageAlt } from "@/lib/cloudinary-utils";
import {
  buildEventJsonLd,
  getEventCanonicalUrl,
  getEventDisplayTitle,
  getEventShareImageUrl,
  serializeJsonLd,
  SITE_NAME,
  truncatePlainText,
} from "@/lib/event-seo";
import type { EventArtistItem } from "@/lib/events-utils";
import {
  getPublicEventBySlug,
  type PublicEventItem,
} from "@/lib/public-events";
import { ArrowLeft, ArrowUpRight, Calendar, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  let e: PublicEventItem | null;
  try {
    e = await getPublicEventBySlug(resolvedParams.slug);
  } catch {
    return {
      title: "Event — Yakshamitraru Germany e.V.",
    };
  }
  if (!e) {
    return {
      title: "Page not found — Yakshamitraru Germany e.V.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }
  const primaryTitle = getEventDisplayTitle(e);
  const title = `${primaryTitle} — ${SITE_NAME}`;
  const fallbackSummary = [
    e.organisedBy ? `Organised by ${e.organisedBy}` : null,
    e.location ? `${e.dateWithWeekday} at ${e.location}` : e.dateWithWeekday,
    e.timeText,
  ]
    .filter(Boolean)
    .join(". ");
  const description =
    truncatePlainText(e.description, 155) ||
    (fallbackSummary ? `${fallbackSummary}.` : undefined);
  const canonicalUrl = getEventCanonicalUrl(e.slug);
  const shareImage = getEventShareImageUrl(e.coverImageUrl);
  const shareImageAlt = e.coverImageAlt || primaryTitle;

  return {
    title,
    ...(description ? { description } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      ...(description ? { description } : {}),
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: "article",
      images: [{ url: shareImage, alt: shareImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      ...(description ? { description } : {}),
      images: [shareImage],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const event = await getPublicEventBySlug(resolvedParams.slug);
  if (!event) notFound();

  const eventJsonLd = buildEventJsonLd(event);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
      />
      <main>
        <EventHero event={event} />
        <div className="bg-background text-foreground py-10 sm:py-12 md:py-16 space-y-10 sm:space-y-12 md:space-y-16">
          <DateVenue event={event} />
          <AboutEventSection description={event.description} />
          {event.artists.length > 0 && (
            <ArtistsSection artists={event.artists} status={event.status} />
          )}
          {event.photos.length > 0 && (
            <EventPhotosSection
              photos={event.photos}
              eventTitle={event.yakshaganaTitle || event.title}
            />
          )}
          {event.videos.length > 0 && (
            <EventVideosSection
              videos={event.videos}
              eventTitle={event.yakshaganaTitle || event.title}
            />
          )}
        </div>
        <ClosingStrip event={event} />
        <SectionSeparator />
      </main>
    </>
  );
}

function EventActionButtons({ event }: { event: PublicEventItem }) {
  if (event.status === "past") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="saffron" size="pill">
          <Link href="/contact?topic=hosting">
            Host a performance like this
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {event.reservationUrl && (
        <Button asChild variant="saffron" size="pill">
          <a
            href={event.reservationUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Reserve seats <ArrowUpRight className="h-4 w-4" />
          </a>
        </Button>
      )}
      <Button
        asChild
        variant={event.reservationUrl ? "outline-cream" : "saffron"}
        size="pill"
      >
        <Link href={`/contact?event=${encodeURIComponent(event.slug)}`}>
          Enquire
        </Link>
      </Button>
    </div>
  );
}

function EventHero({ event }: { event: PublicEventItem }) {
  const primaryHeading = event.yakshaganaTitle || event.title;
  const secondaryHeading = event.yakshaganaTitle ? event.title : null;

  return (
    <section className="relative min-h-[72svh] w-full overflow-hidden bg-forest-deep text-cream">
      <div className="absolute inset-0">
        <CloudinaryImage
          src={event.image}
          alt={event.coverImageAlt || primaryHeading}
          fill
          sizes="100vw"
          className="object-cover object-center opacity-70"
          preload
        />
        <div className="absolute inset-0 bg-linear-to-b from-forest-deep/80 via-forest-deep/45 to-forest-deep" />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 right-[10%] h-150 w-150 gold-radial opacity-25"
        />
      </div>

      <div className="relative container-page pt-32 md:pt-40 pb-16 md:pb-24 min-h-[72svh] flex flex-col">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-cream/70 hover:text-saffron text-sm w-fit"
        >
          <ArrowLeft className="h-4 w-4" /> All events
        </Link>

        <div className="mt-auto max-w-4xl pt-12">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-cream/25 bg-cream/10 backdrop-blur-md px-3 py-1 text-[11px] font-medium tracking-[0.16em] uppercase text-cream">
              {event.eventTypeLabel}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/10 backdrop-blur-md px-3 py-1 text-[11px] font-medium tracking-[0.16em] uppercase text-cream">
              {event.status === "upcoming" ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-saffron soft-pulse" />
                  Upcoming
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-cream/50" />
                  Past
                </>
              )}
            </span>
            {event.status === "upcoming" && event.countdownLabel && (
              <span className="inline-flex items-center rounded-full border border-saffron/40 bg-saffron/15 backdrop-blur-md px-3 py-1 text-[11px] font-medium tracking-[0.12em] uppercase text-saffron">
                {event.countdownLabel}
              </span>
            )}
          </div>

          <h1 className="mt-6 font-serif text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[1.05] text-cream text-balance drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
            {primaryHeading}
          </h1>

          {secondaryHeading && (
            <p className="mt-3 font-serif text-xl md:text-2xl text-cream/85">
              {secondaryHeading}
            </p>
          )}

          {event.organisedBy && (
            <p className="mt-4 text-sm md:text-base text-saffron/90">
              Organised by {event.organisedBy}
            </p>
          )}

          <div className="mt-8">
            <EventActionButtons event={event} />
          </div>
        </div>
      </div>
    </section>
  );
}

function DateVenue({ event }: { event: PublicEventItem }) {
  return (
    <section className="container-page">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        <BrandCard variant="outline" className="p-8 md:p-10">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest-deep text-saffron">
              <Calendar className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="eyebrow text-forest-deep/60">When</div>
              <h2 className="heading-lg mt-2 text-forest-deep">
                <span className="block">{event.weekday}</span>
                <span className="block mt-1">{event.date}</span>
              </h2>
              {event.timeText && (
                <p className="mt-3 text-base text-forest-deep/80">
                  {event.timeText}
                </p>
              )}
            </div>
          </div>
        </BrandCard>

        <BrandCard variant="forest" className="p-8 md:p-10">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cream/10 text-saffron">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="eyebrow text-saffron">Where</div>
              {event.location && (
                <>
                  <h2 className="heading-lg mt-2 text-cream">
                    {event.location}
                  </h2>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <a
                      href={`https://www.google.com/maps/search/${encodeURIComponent(event.location)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-cream/70 hover:text-saffron underline underline-offset-4"
                    >
                      Open in maps ↗
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        </BrandCard>
      </div>
    </section>
  );
}

function splitDescriptionParagraphs(description: string): string[] {
  return description
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function AboutEventSection({ description }: { description: string }) {
  const paragraphs = splitDescriptionParagraphs(description);
  if (paragraphs.length === 0) return null;

  return (
    <section id="about-event" className="container-page">
      <div className="max-w-3xl">
        <SectionHeader
          eyebrow="Overview"
          title={
            <>
              About this <span className="italic">event</span>
            </>
          }
        />
        <div className="mt-6 md:mt-8 space-y-4 text-base md:text-lg text-ink-soft leading-relaxed">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

const ARTIST_PORTRAIT_BY_NAME = new Map(
  ARTISTS.map((artist) => [
    artist.name.trim().toLowerCase(),
    artist.heroImage,
  ]),
);

function getArtistInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function ArtistsSection({
  artists,
  status,
}: {
  artists: EventArtistItem[];
  status: "upcoming" | "past";
}) {
  return (
    <section id="artists" className="container-page">
      <div className="mb-6 md:mb-8">
        <SectionHeader
          eyebrow="On stage"
          title={
            status === "upcoming" ? (
              <>
                Artists <span className="italic">performing</span>
              </>
            ) : (
              <>
                Artists who <span className="italic">performed</span>
              </>
            )
          }
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {artists.map((artist, index) => {
          const portrait = ARTIST_PORTRAIT_BY_NAME.get(
            artist.name.trim().toLowerCase(),
          );
          const initials = getArtistInitials(artist.name);

          return (
            <BrandCard
              key={`${artist.name}-${artist.role ?? ""}-${index}`}
              variant="outline"
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-forest-deep/10 bg-secondary">
                {portrait ? (
                  <Image
                    src={portrait}
                    alt={getDefaultArtistImageAlt(artist.name, artist.role)}
                    fill
                    sizes="96px"
                    className="object-cover"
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

              <div className="min-w-0 flex-1">
                <div className="font-serif text-xl sm:text-2xl leading-snug text-forest-deep break-words">
                  {artist.name}
                </div>
                {artist.role && (
                  <div className="mt-1 text-sm text-ink-soft leading-relaxed break-words">
                    {artist.role}
                  </div>
                )}
              </div>
            </BrandCard>
          );
        })}
      </div>
    </section>
  );
}

function ClosingStrip({ event }: { event: PublicEventItem }) {
  const isUpcoming = event.status === "upcoming";

  return (
    <Section tone="forest" size="sm" className="py-10 sm:py-12 md:py-14">
      <div className="space-y-8 md:space-y-10">
        {isUpcoming && (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl">
              <div className="eyebrow text-saffron">Join us</div>
              <h2 className="mt-2 font-serif text-2xl md:text-3xl text-cream">
                Ready to attend or have a question about this event?
              </h2>
            </div>
            <EventActionButtons event={event} />
          </div>
        )}

        <div
          className={`flex flex-col md:flex-row md:items-center md:justify-between gap-6 ${
            isUpcoming ? "border-t border-cream/15 pt-8 md:pt-10" : ""
          }`}
        >
          <div className="max-w-xl">
            <div className="eyebrow text-saffron">
              Bring Yakshagana to your stage
            </div>
            <h2 className="mt-2 font-serif text-2xl md:text-3xl text-cream">
              Interested in hosting a Yakshagana performance in your city?
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button asChild variant="saffron" size="pill">
              <Link href="/contact?topic=hosting">
                Host a performance like this
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}
