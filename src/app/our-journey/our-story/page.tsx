import { Section, SectionSeparator } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { getDefaultShareImageUrl, SITE_NAME } from "@/lib/event-seo";
import { toAbsoluteSiteUrl } from "@/lib/site-url";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

const canonicalUrl = toAbsoluteSiteUrl("/our-journey/our-story");
const shareImage = getDefaultShareImageUrl();

export const metadata: Metadata = {
  title: `Our Story — ${SITE_NAME}`,
  description:
    "How Yakshagana was introduced for the first time by expats in Europe in 2018 — the history behind Yakshamitraru Germany e.V.",
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: `Our Story — ${SITE_NAME}`,
    description:
      "How Yakshagana was introduced for the first time by expats in Europe in 2018 — the history behind Yakshamitraru Germany e.V.",
    url: canonicalUrl,
    siteName: SITE_NAME,
    type: "article",
    images: [{ url: shareImage }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Our Story — ${SITE_NAME}`,
    description:
      "How Yakshagana was introduced for the first time by expats in Europe in 2018 — the history behind Yakshamitraru Germany e.V.",
    images: [shareImage],
  },
};

export default function OurStoryPage() {
  return (
    <main>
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
          <div className="max-w-3xl mx-auto">
            <Link
              href="/our-journey"
              className="inline-flex items-center gap-2 text-cream/75 hover:text-saffron text-sm w-fit transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Our Journey
            </Link>

            <div className="mt-8 eyebrow text-saffron flex items-center gap-3">
              <span className="hairline bg-saffron hairline-grow" />
              <span>Our Journey</span>
            </div>

            <h1 className="mt-5 display-1 text-cream text-balance drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
              Our <em className="italic font-light">Story</em>.
            </h1>
          </div>
        </div>
      </section>

      <Section tone="cream">
        <article className="mx-auto max-w-3xl">
          <div className="space-y-6 text-base sm:text-lg md:text-[1.1875rem] text-ink-soft leading-[1.85] text-pretty">
            <p>
              Apurva Beleyur’s quest to reconnect to his artistic roots led him
              to initiate a discussion with a friend (Due to GDPR restriction,
              name has been masked), whose Yakshagana within him motivated them
              to perform a first Yakshagana performance together in 2018 in
              &quot;Kannada Rajyothsava&quot; event organised by Rhein Main
              Kannada Sangha e.V, in Frankfurt Germany. While Apurva Beleyur
              convinced organisers to introduce Yakshagana and secured the first
              lengthy stage performance in Europe, his friend coordinated with
              costume wearing and make-up. Thereby, Yakshagana was successfully
              introduced for the first time by the expats in Europe.
            </p>
            <p>
              The duo performed Yakshagana &quot;Babruvahana Kalaga&quot; (Along
              with a supporting character by Loukya Balasubramaniam) which
              received standing applause from the audience and the door to
              <strong className="font-semibold text-forest-deep">
                {" "}
                Yakshagana in Europe
              </strong>{" "}
              opened up. Since then, the duo have performed a number of shows
              together within Germany until 2020 under the informal name{" "}
              <strong className="font-semibold text-forest-deep">
                Yakshamitraru
              </strong>
              .
            </p>
          </div>

          <div className="mt-12 pt-8 border-t border-border">
            <Button asChild variant="outline-ink" size="pill">
              <Link href="/our-journey">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Our Journey
              </Link>
            </Button>
          </div>
        </article>
      </Section>

      <SectionSeparator />
    </main>
  );
}
