import { ArtistCard } from "@/components/site/ArtistCard";
import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeader } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { getArtistInitials } from "@/lib/artists-utils";
import type { PublicArtistListItem } from "@/lib/public-artists";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface ArtistsClientProps {
  artists: ReadonlyArray<PublicArtistListItem>;
}

export default function ArtistsClient({ artists }: ArtistsClientProps) {
  const spotlight = artists.find((artist) => artist.featured) ?? null;

  return (
    <>
      {/* Hero */}
      <PageHero
        padY="tall"
        eyebrow="The Ensemble"
        title={
          <>
            The faces of{" "}
            <em className="italic font-light">Yakshamitraru Germany</em>.
          </>
        }
        lede="A registered ensemble of vesha performers, bhagavatas and himmela musicians — trained in the Tenkutittu and Badagutittu traditions, based across Germany and touring Europe."
      />

      {/* Featured Artist Spotlight */}
      {spotlight && (
        <Section tone="cream" size="sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-14 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="eyebrow text-crimson flex items-center gap-3">
                <span className="hairline bg-crimson/60 hairline-grow" />
                <span>Artist in focus</span>
              </div>
              <h2 className="mt-6 font-serif text-5xl md:text-6xl leading-[1.02] text-forest-deep text-balance">
                {spotlight.name.split(" ")[0]}{" "}
                {spotlight.name.split(" ").length > 1 && (
                  <em className="italic font-light text-forest-deep/80">
                    {spotlight.name.split(" ").slice(1).join(" ")}
                  </em>
                )}
              </h2>
              <p className="mt-4 eyebrow text-forest-deep/65">
                {spotlight.mainRole}
              </p>

              {spotlight.shortDescription && (
                <p className="mt-5 text-base md:text-lg text-ink-soft leading-relaxed line-clamp-4 max-w-xl">
                  {spotlight.shortDescription}
                </p>
              )}

              <div className="mt-7">
                <Button asChild variant="forest" size="pill">
                  <Link href={`/artists/${spotlight.slug}`}>
                    Read more
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 relative">
              <Link
                href={`/artists/${spotlight.slug}`}
                aria-label={`${spotlight.name} — Read more`}
                className="group block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-4 focus-visible:ring-offset-cream"
              >
                <div className="relative aspect-4/5 overflow-hidden rounded-3xl bg-forest-deep media-zoom">
                  {spotlight.photoUrl ? (
                    <CloudinaryImage
                      src={spotlight.photoUrl}
                      alt={spotlight.photoAlt}
                      fill
                      sizes="(max-width: 1023px) 100vw, 48vw"
                      className="object-cover object-top"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="grid h-full w-full place-items-center bg-forest-deep font-serif text-7xl sm:text-8xl font-medium tracking-wide text-cream/85"
                    >
                      {getArtistInitials(spotlight.name)}
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-linear-to-t from-forest-deep/40 via-transparent to-transparent"
                  />
                </div>
              </Link>
              <div className="hidden md:block absolute -bottom-6 -left-6 rounded-2xl bg-cream shadow-2xl p-5 max-w-55 pointer-events-none">
                <div className="eyebrow text-crimson text-[10px]">Featured</div>
                <div className="mt-2 font-serif text-lg text-forest-deep leading-tight">
                  Featured member of the ensemble.
                </div>
              </div>
              <div
                aria-hidden="true"
                className="hidden md:block absolute -top-6 -right-6 h-24 w-24 rounded-full bg-saffron/20 blur-2xl pointer-events-none"
              />
            </div>
          </div>
        </Section>
      )}

      {/* Team Grid */}
      <Section tone="cream" size="sm">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-10 md:mb-12">
          <SectionHeader
            eyebrow="The Team"
            title={
              <>
                Meet the <em className="italic font-light">Yakshamitraru</em>{" "}
                team.
              </>
            }
          />
        </div>

        {artists.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-7">
            {artists.map((artist) => (
              <ArtistCard
                key={artist.id}
                name={artist.name}
                role={artist.mainRole}
                image={artist.photoUrl}
                imageAlt={artist.photoAlt}
                href={`/artists/${artist.slug}`}
              />
            ))}
          </div>
        )}

        <p className="mt-10 md:mt-12 text-center text-sm sm:text-base italic text-ink-soft">
          More team members and performers will be added soon. Stay tuned!
        </p>
      </Section>

      {/* Join Us CTA */}
      <Section tone="forest">
        <div className="grid md:grid-cols-[1.2fr_1fr] gap-12 items-center">
          <div>
            <div className="eyebrow text-saffron flex items-center gap-3">
              <span className="hairline bg-saffron/60" />
              <span>Join the Ensemble</span>
            </div>
            <h2 className="display-2 mt-6 text-cream">
              Are you a <em className="italic font-light">Yakshagana</em> artist
              in Europe?
            </h2>
            <p className="lede mt-6 text-cream/80 max-w-xl">
              We welcome vesha performers, bhagavatas, chande and maddale
              musicians based in Germany and neighbouring countries.
            </p>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <Button asChild variant="saffron" size="xl">
              <a href="mailto:yakshamitrarugermany@gmail.com?subject=Ensemble%20enquiry">
                Apply to join
              </a>
            </Button>
            <Button asChild variant="outline-cream" size="xl">
              <Link href="/contact#booking">Collaborate with us</Link>
            </Button>
            <p className="text-sm text-cream/60 md:text-right max-w-xs">
              Only artists belonging to Yakshamitraru Germany e.V. are listed on
              this site.
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}
