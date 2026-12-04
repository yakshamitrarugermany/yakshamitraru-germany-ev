import { EmptyState } from "@/components/site/EmptyState";
import { PageHero } from "@/components/site/PageHero";
import { Section, SectionHeader } from "@/components/site/Section";
import { TestimonialsList } from "@/components/site/TestimonialCard";
import { Button } from "@/components/ui/button";
import { getPublicApprovedTestimonials } from "@/lib/public-testimonials";
import type { Metadata } from "next";
import { TestimonialForm } from "./TestimonialForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Testimonials",
  description:
    "Reflections and reviews from audiences, theatre hosts, festival organisers and fellow artists across Europe on Yakshamitraru Germany e.V. performances.",
};

export default async function TestimonialsPage() {
  const { items: testimonials } = await getPublicApprovedTestimonials({
    throwOnError: true,
  });

  return (
    <>
      <PageHero
        eyebrow="In Their Words · Testimonials"
        title={
          <>
            Words from our <em className="italic font-light">audiences</em> and{" "}
            <em className="italic font-light">hosts</em>
          </>
        }
        lede="Reflections from theatre directors, festival curators, fellow artists and audience members who have experienced Yakshamitraru Germany across Europe."
        actions={
          <Button asChild variant="saffron" size="xl">
            <a href="#share-your-experience">Share your experience</a>
          </Button>
        }
      />

      <Section tone="cream">
        {testimonials.length === 0 ? (
          <EmptyState
            title="No reviews published yet."
            description="Have you attended or hosted a Yakshamitraru performance? Share your experience below."
            action={
              <Button asChild variant="forest" size="lg">
                <a href="#share-your-experience">Share your experience</a>
              </Button>
            }
          />
        ) : (
          <TestimonialsList items={testimonials} />
        )}

        <p className="mt-6 text-sm italic text-ink-soft leading-relaxed">
          Testimonials are published by Yakshamitraru Germany with the
          permission of the people who shared them.
        </p>
      </Section>

      <Section
        tone="muted"
        size="sm"
        id="share-your-experience"
        className="border-t border-border/60"
      >
        <SectionHeader
          eyebrow="Your Voice"
          title={
            <>
              Share your <em className="italic font-light">experience.</em>
            </>
          }
          lede="Were you in the audience or did you host a Yakshamitraru performance? Leave your reflections below."
        />
        <TestimonialForm />
      </Section>
    </>
  );
}
