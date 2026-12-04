import { getDefaultShareImageUrl, SITE_NAME } from "@/lib/event-seo";
import {
  getPublicEventsPageData,
  getUpcomingPublicEventOptions,
  parseEventTypeParam,
  parsePastLimitParam,
  parseWhenParam,
} from "@/lib/public-events";
import { toAbsoluteSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import EventsClient from "./EventsClient";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const title = `Events & Tour Dates — ${SITE_NAME}`;
  const description =
    "Upcoming and past Yakshagana performances, workshops and tour dates across Germany and Europe by Yakshamitraru Germany e.V.";
  const canonicalUrl = toAbsoluteSiteUrl("/events");
  const shareImage = getDefaultShareImageUrl();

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
      type: "website",
      images: [{ url: shareImage }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{
    when?: string | string[];
    type?: string | string[];
    past?: string | string[];
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const when = parseWhenParam(resolvedSearchParams.when);
  const type = parseEventTypeParam(resolvedSearchParams.type);
  const pastLimit = parsePastLimitParam(resolvedSearchParams.past);

  const [{ upcomingEvents, pastEvents, totalPastCount }, enquiryEventOptions] =
    await Promise.all([
      getPublicEventsPageData({ when, type, pastLimit }),
      getUpcomingPublicEventOptions(),
    ]);

  return (
    <EventsClient
      upcomingEvents={upcomingEvents}
      pastEvents={pastEvents}
      totalPastCount={totalPastCount}
      pastLimit={pastLimit}
      when={when}
      type={type}
      enquiryEventOptions={enquiryEventOptions}
    />
  );
}
