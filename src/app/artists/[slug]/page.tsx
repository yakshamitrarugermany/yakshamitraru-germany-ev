import { ArtistRolePhotosSection } from "@/components/site/ArtistRolePhotosSection";
import { BrandCard } from "@/components/site/BrandCard";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import {
  Section,
  SectionHeader,
  SectionSeparator,
} from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { getArtistInitials } from "@/lib/artists-utils";
import {
  getDefaultShareImageUrl,
  resolveEventCoverImageUrl,
  SITE_NAME,
  truncatePlainText,
} from "@/lib/event-seo";
import {
  getPublicArtistBySlug,
  type PublicArtistDetail,
  type PublicArtistEventItem,
} from "@/lib/public-artists";
import { toAbsoluteSiteUrl } from "@/lib/site-url";
import { ArrowLeft, Calendar, MapPin, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  let artist: PublicArtistDetail | null;
  try {
    artist = await getPublicArtistBySlug(slug);
  } catch {
    return {
      title: `Artist — ${SITE_NAME}`,
    };
  }

  if (!artist) {
    return {
      title: `Page not found — ${SITE_NAME}`,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = `${artist.name} — ${SITE_NAME}`;
  const description =
    truncatePlainText(artist.shortDescription || artist.bio, 155) ||
    `${artist.name} (${artist.mainRole}) — ensemble artist with ${SITE_NAME}.`;
  const canonicalUrl = toAbsoluteSiteUrl(
    `/artists/${encodeURIComponent(artist.slug)}`,
  );
  const shareImage =
    resolveEventCoverImageUrl(artist.photoUrl) ?? getDefaultShareImageUrl();

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: "profile",
      images: [{ url: shareImage, alt: artist.photoAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

function splitParagraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default async function ArtistDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const artist = await getPublicArtistBySlug(slug);
  if (!artist) {
    notFound();
  }

  const bioParagraphs = splitParagraphs(artist.bio);
  const hasBodySections =
    bioParagraphs.length > 0 ||
    artist.rolePhotos.length > 0 ||
    artist.events.length > 0;

  return (
    <main>
      <ArtistHero artist={artist} />

      {hasBodySections && (
        <div className="bg-background text-foreground py-10 sm:py-12 md:py-16 space-y-10 sm:space-y-12 md:space-y-16">
          {bioParagraphs.length > 0 && (
            <section id="bio" className="container-page">
              <div className="max-w-3xl">
                <SectionHeader
                  eyebrow="About"
                  title={
                    <>
                      Artist <span className="italic">biography</span>
                    </>
                  }
                />
                <div className="mt-6 md:mt-8 space-y-4 text-base md:text-lg text-ink-soft leading-relaxed">
                  {bioParagraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </section>
          )}

          {artist.rolePhotos.length > 0 && (
            <ArtistRolePhotosSection
              photos={artist.rolePhotos}
              artistName={artist.name}
            />
          )}

          {artist.events.length > 0 && (
            <ArtistEventsSection events={artist.events} />
          )}
        </div>
      )}

      <Section tone="forest" size="sm" className="py-10 sm:py-12 md:py-14">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-xl">
            <div className="eyebrow text-saffron">The Ensemble</div>
            <h2 className="mt-2 font-serif text-2xl md:text-3xl text-cream">
              Explore more artists of Yakshamitraru Germany.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button asChild variant="saffron" size="pill">
              <Link href="/artists">All artists</Link>
            </Button>
            <Button asChild variant="outline-cream" size="pill">
              <Link href="/contact?topic=hosting">Book a performance</Link>
            </Button>
          </div>
        </div>
      </Section>
      <SectionSeparator />
    </main>
  );
}

function ArtistHero({ artist }: { artist: PublicArtistDetail }) {
  const initials = getArtistInitials(artist.name);

  return (
    <section className="relative overflow-hidden bg-[#2a060b] text-cream pt-28 md:pt-36 pb-14 md:pb-20">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,#5a0d18_0%,#2a060b_55%,#1a0308_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-[12%] h-160 w-160 gold-radial opacity-35"
      />

      <div className="relative container-page">
        <Link
          href="/artists"
          className="inline-flex items-center gap-2 text-cream/75 hover:text-saffron text-sm w-fit transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All artists
        </Link>

        <div className="mt-8 md:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="relative aspect-4/5 w-full max-w-sm lg:max-w-md mx-auto lg:mx-0 overflow-hidden rounded-3xl border border-cream/15 bg-forest-deep shadow-2xl">
              {artist.photoUrl ? (
                <CloudinaryImage
                  src={artist.photoUrl}
                  alt={artist.photoAlt}
                  fill
                  sizes="(max-width: 1023px) 90vw, 420px"
                  className="object-cover object-top"
                  preload
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="grid h-full w-full place-items-center bg-forest-deep font-serif text-7xl sm:text-8xl font-medium tracking-wide text-cream/85"
                >
                  {initials}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="eyebrow text-saffron flex items-center gap-3">
              <span className="hairline bg-saffron hairline-grow" />
              <span>
                {artist.featured ? "Featured Artist" : "Ensemble Artist"}
              </span>
            </div>

            <h1 className="mt-5 font-serif text-[clamp(2.25rem,5.2vw,4.25rem)] leading-[1.04] text-cream text-balance drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
              {artist.name}
            </h1>

            <p className="mt-4 inline-flex items-center rounded-full border border-cream/25 bg-cream/10 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-cream">
              {artist.mainRole}
            </p>

            {artist.shortDescription && (
              <p className="mt-6 lede text-cream/85 max-w-2xl">
                {artist.shortDescription}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ArtistEventsSection({
  events,
}: {
  events: ReadonlyArray<PublicArtistEventItem>;
}) {
  return (
    <section id="events" className="container-page">
      <div className="mb-6 md:mb-8">
        <SectionHeader
          eyebrow="On stage"
          title={
            <>
              Events &amp; <span className="italic">performances</span>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7">
        {events.map((event) => {
          const combinedHeading = event.yakshaganaTitle
            ? `${event.yakshaganaTitle} - ${event.title}`
            : event.title;
          const eventHref = `/events/${event.slug}`;

          return (
            <BrandCard
              key={event.id}
              variant="forest"
              interactive
              className="group/card relative flex flex-col has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-saffron has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-cream"
            >
              <div className="relative aspect-16/10 overflow-hidden bg-forest-deep">
                <CloudinaryImage
                  src={event.image}
                  alt={event.coverImageAlt}
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 motion-reduce:transition-none group-hover/card:scale-105 motion-reduce:group-hover/card:scale-100"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-t from-forest-deep via-forest-deep/30 to-transparent"
                />
                <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-cream/10 backdrop-blur-md border border-cream/20 px-3 py-1 text-[10px] tracking-[0.28em] uppercase text-cream">
                  {event.status === "upcoming" ? (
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

              <div className="p-6 flex flex-col gap-4 flex-1">
                <h3 className="font-serif text-2xl leading-[1.15] tracking-[-0.02em] text-cream text-pretty break-words">
                  <Link
                    href={eventHref}
                    data-card-link=""
                    className="rounded-sm transition-colors group-hover/card:text-saffron focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:z-10"
                  >
                    {combinedHeading}
                  </Link>
                </h3>

                <div className="mt-auto space-y-2 text-sm text-cream/80">
                  {event.roles.length > 0 && (
                    <div className="flex items-start gap-2.5">
                      <Sparkles
                        className="h-4 w-4 text-saffron shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">
                        <span className="text-saffron/90 font-medium">
                          {event.roles.length > 1 ? "Roles:" : "Role:"}
                        </span>{" "}
                        {event.roles.join(", ")}
                      </span>
                    </div>
                  )}
                  <div className="flex items-start gap-2.5">
                    <Calendar
                      className="h-4 w-4 text-saffron shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{event.date}</span>
                  </div>
                  {event.location && (
                    <div className="flex items-start gap-2.5">
                      <MapPin
                        className="h-4 w-4 text-saffron shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">
                        {event.location}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </BrandCard>
          );
        })}
      </div>
    </section>
  );
}
