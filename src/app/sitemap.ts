import { getPublicArtistSitemapEntries } from "@/lib/public-artists";
import { getPublishedEventSitemapEntries } from "@/lib/public-events";
import { toAbsoluteSiteUrl } from "@/lib/site-url";
import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const STATIC_PUBLIC_PATHS = [
  "/",
  "/events",
  "/our-journey",
  "/our-journey/our-story",
  "/tradition",
  "/artists",
  "/gallery",
  "/testimonials",
  "/contact",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_PUBLIC_PATHS.map(
    (path) => ({
      url: toAbsoluteSiteUrl(path),
    }),
  );

  const [publishedEvents, artists] = await Promise.all([
    getPublishedEventSitemapEntries(),
    getPublicArtistSitemapEntries(),
  ]);

  const eventEntries: MetadataRoute.Sitemap = publishedEvents.map((event) => ({
    url: toAbsoluteSiteUrl(`/events/${encodeURIComponent(event.slug)}`),
    lastModified: event.updatedAt,
  }));

  const artistEntries: MetadataRoute.Sitemap = artists.map((artist) => ({
    url: toAbsoluteSiteUrl(`/artists/${encodeURIComponent(artist.slug)}`),
    lastModified: artist.updatedAt,
  }));

  return [...staticEntries, ...eventEntries, ...artistEntries];
}
