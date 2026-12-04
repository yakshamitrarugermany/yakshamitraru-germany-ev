import { getPublishedEventSitemapEntries } from "@/lib/public-events";
import { toAbsoluteSiteUrl } from "@/lib/site-url";
import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const STATIC_PUBLIC_PATHS = [
  "/",
  "/events",
  "/our-journey",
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

  const publishedEvents = await getPublishedEventSitemapEntries();
  const eventEntries: MetadataRoute.Sitemap = publishedEvents.map((event) => ({
    url: toAbsoluteSiteUrl(`/events/${encodeURIComponent(event.slug)}`),
    lastModified: event.updatedAt,
  }));

  return [...staticEntries, ...eventEntries];
}
