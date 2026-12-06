"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

function GoldOrnamentRule() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-3 select-none"
    >
      <span className="h-px w-16 sm:w-28 bg-linear-to-r from-transparent via-saffron-deep/55 to-saffron-deep/80" />
      <span className="h-1.5 w-1.5 rotate-45 bg-saffron-deep/80" />
      <span className="h-px w-16 sm:w-28 bg-linear-to-l from-transparent via-saffron-deep/55 to-saffron-deep/80" />
    </div>
  );
}

export function OurStorySection() {
  const [expanded, setExpanded] = useState(false);
  const fullStoryId = useId();

  return (
    <div>
      <div className="eyebrow text-forest flex items-center gap-3">
        <span className="hairline bg-forest hairline-grow" />
        <span>The Beginning</span>
      </div>

      <h2 className="mt-6 font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.02] text-forest-deep text-balance">
        Our Story.
      </h2>

      {/* Short intro always visible */}
      <p className="mt-5 text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
        Apurva Beleyur’s quest to reconnect to his artistic roots led him to
        initiate a discussion with a friend (Due to GDPR restriction, name has
        been masked), whose Yakshagana within him motivated them to perform a
        first Yakshagana performance together in 2018 in &quot;Kannada
        Rajyothsava&quot; event organised by Rhein Main Kannada Sangha e.V, in
        Frankfurt Germany. While Apurva Beleyur convinced organisers to
        introduce Yakshagana and secured the first lengthy stage performance in
        Europe, his friend coordinated with costume wearing and make-up.
        Thereby, Yakshagana was successfully introduced for the first time by
        the expats in Europe.
      </p>

      {/* Collapsible remainder of the story */}
      <div id={fullStoryId} hidden={!expanded} className="mt-4 space-y-4">
        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          The duo performed Yakshagana &quot;Babruvahana Kalaga&quot; (Along
          with a supporting character by Loukya Balasubramaniam) which received
          standing applause from the audience and the door to
          <strong> Yakshagana in Europe</strong> opened up. Since then, the duo
          have performed a number of shows together within Germany until 2020
          under the informal name <strong>Yakshamitraru</strong>.
        </p>

        <h3 className="pt-4 font-serif text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.05] text-forest-deep text-balance">
          Where It All Began.
        </h3>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed">
          Every achiever has a story, so does{" "}
          <strong>Yakshamitraru Germany!</strong>
        </p>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          In 2021, while Europe was slowly healing from the Corona pandemic,
          Yakshagana began to bloom – far beyond the borders of Germany.
        </p>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          Apurva Beleyur was invited to Paris, France by the France Kannada
          Balaga for a Yakshagana Performance. As his friend was not residing in
          Europe, Apurva Beleyur trained Madhushree Devaraj and took Yakshagana
          to France under the name <strong>Yakshamitraru Germany</strong>. He
          also created the team&apos;s official logo,{" "}
          <em className="italic font-medium">
            thereby laying the foundation stone
          </em>{" "}
          for what would grow into <strong>Yakshamitraru Germany</strong>.
        </p>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          After the successful performances, Apurva Beleyur initiated, led,
          conceptualized, named and majorly financed{" "}
          <strong>Yakshamitraru Germany </strong>and called upon interested
          theatre background artists in Germany to expand the team. Through
          which Shashidhar Nairy, Sushma Ravindra got introduced. Later on, the
          friend joined back to the newly formed team{" "}
          <strong>Yakshamitraru Germany</strong>. Under Apurva Beleyur’s
          guidance, the team played Yakshagana &quot;Jatayu Moksha&quot; in
          Frankfurt, Germany. Afterwards Shrihari Hosamane and Prateek Hegde
          Bengle contacted Apurva Beleyur and completed the Team.
        </p>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          Until 2024, <strong>Yakshamitraru Germany </strong>was the only
          recognised and established Yakshagana &quot;Team&quot; operated in
          Europe by expats.
        </p>

        <p className="text-base md:text-lg text-ink-soft leading-relaxed text-justify hyphens-none max-sm:text-[15px]">
          From 2021 till 2026, Yakshagana was introduced and performed by the
          team in Germany, France, Sweden, The Netherlands, Poland, Switzerland,
          Spain, Denmark and Finland.
        </p>
      </div>

      <div className="mt-6">
        <Button
          type="button"
          variant="outline-ink"
          size="pill"
          aria-expanded={expanded}
          aria-controls={fullStoryId}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? "Show less" : "Read more"}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-4 w-4 transition-transform duration-300 motion-reduce:transition-none",
              expanded && "rotate-180",
            )}
          />
        </Button>
      </div>

      {/* Centred pull quote with subtle gold ornament lines */}
      <figure className="mt-14 md:mt-18 mx-auto max-w-3xl text-center">
        <GoldOrnamentRule />
        <blockquote className="my-7 md:my-9 font-serif text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.18] tracking-[-0.02em] text-forest-deep text-balance">
          &ldquo;Yakshamitraru Germany created the{" "}
          <em className="italic font-light text-crimson">Yakshagana wave </em>in
          Europe.&rdquo;
        </blockquote>
        <GoldOrnamentRule />
      </figure>
    </div>
  );
}
