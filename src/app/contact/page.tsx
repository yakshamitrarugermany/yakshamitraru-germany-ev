import heroAsset from "@/assets/hero.jpg.asset.json";
import type { InquiryTopic } from "@/app/contact/schema";
import { getUpcomingPublicEventOptions } from "@/lib/public-events";
import type { Metadata } from "next";
import ContactClient from "./ContactClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Book — Yakshamitraru Germany e.V.",
  description:
    "Book Yakshagana for your stage in Europe. Enquiry form, WhatsApp, direct contact and address of Yakshamitraru Germany e.V.",
  openGraph: {
    title: "Contact & Book — Yakshamitraru Germany e.V.",
    description:
      "Enquiry form, WhatsApp and direct contact for performances across Europe.",
    images: [{ url: heroAsset.url }],
  },
  twitter: {
    images: [heroAsset.url],
  },
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{
    event?: string | string[];
    topic?: string | string[];
  }>;
}) {
  const [resolved, upcomingEvents] = await Promise.all([
    searchParams,
    getUpcomingPublicEventOptions(),
  ]);

  const rawSlug = Array.isArray(resolved.event)
    ? resolved.event[0]
    : resolved.event;
  const slug = rawSlug?.trim();

  const rawTopic = Array.isArray(resolved.topic)
    ? resolved.topic[0]
    : resolved.topic;
  const topicParam = rawTopic?.trim().toLowerCase();

  let initialTopic: InquiryTopic | "" = "";
  let initialEventId = "";

  if (slug) {
    // Only preselect if the event is PUBLISHED and upcoming (Europe/Berlin)
    const matched = upcomingEvents.find((ev) => ev.slug === slug);
    if (matched) {
      initialTopic = "event_question";
      initialEventId = matched.id;
    }
  } else if (topicParam === "hosting") {
    initialTopic = "hosting";
  }

  return (
    <ContactClient
      upcomingEvents={upcomingEvents}
      initialTopic={initialTopic}
      initialEventId={initialEventId}
    />
  );
}
