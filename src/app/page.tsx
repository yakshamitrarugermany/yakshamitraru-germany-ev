import heroAsset from "@/assets/hero.jpg.asset.json";
import { AboutSection } from "@/components/site/AboutSection";
import { BookSection } from "@/components/site/BookSection";
import { EuropeBanner } from "@/components/site/EuropeBanner";
import { GalleryPreview } from "@/components/site/GalleryPreview";
import { Hero } from "@/components/site/Hero";
import { Mission } from "@/components/site/Mission";
import { Newsletter } from "@/components/site/Newsletter";
import { SectionSeparator } from "@/components/site/Section";
import { Testimonials } from "@/components/site/Testimonials";
import { UpcomingPerformance } from "@/components/site/UpcomingPerformance";
import {
  buildPerformingGroupJsonLd,
  serializeJsonLd,
} from "@/lib/event-seo";
import {
  getNextPublicPerformance,
  getUpcomingPublicEventOptions,
} from "@/lib/public-events";
import { getPublicApprovedTestimonials } from "@/lib/public-testimonials";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yakshamitraru Germany e.V. — Yakshagana across Europe",
  description:
    "A registered German cultural association bringing Yakshagana — the 400-year-old dance-theatre of India — to stages across Europe. Book a performance.",
  openGraph: {
    title: "Yakshamitraru Germany e.V. — Yakshagana across Europe",
    description:
      "Ancient dance-theatre. Modern European stages. Book a Yakshagana performance with Yakshamitraru Germany e.V.",
    images: [{ url: heroAsset.url }],
  },
  twitter: {
    images: [heroAsset.url],
  },
};

export default async function HomePage() {
  const [nextPerformance, approvedTestimonials, upcomingEventOptions] =
    await Promise.all([
      getNextPublicPerformance(),
      getPublicApprovedTestimonials(),
      getUpcomingPublicEventOptions(),
    ]);

  const performingGroupJsonLd = buildPerformingGroupJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(performingGroupJsonLd),
        }}
      />
      <main>
        <EuropeBanner />
        <Hero />
        <Testimonials items={approvedTestimonials.items} />
        <SectionSeparator />
        <UpcomingPerformance event={nextPerformance.event} />
        <SectionSeparator />
        <AboutSection />
        <SectionSeparator />
        <GalleryPreview />
        <SectionSeparator />
        <Mission />
        <BookSection upcomingEvents={upcomingEventOptions} />
        <Newsletter />
      </main>
    </>
  );
}
