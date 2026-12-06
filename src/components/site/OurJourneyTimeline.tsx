"use client";

import { BrandCard } from "@/components/site/BrandCard";
import type { PublicMilestoneItem } from "@/lib/public-milestones";
import { motion, useReducedMotion } from "framer-motion";
import {
  Award,
  Building2,
  Drama,
  Globe,
  Globe2,
  GraduationCap,
  Languages,
  MapPin,
  Music4,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

function pickMilestoneIcon(milestone: PublicMilestoneItem): LucideIcon {
  const haystack = `${milestone.title} ${milestone.description}`.toLowerCase();

  if (haystack.includes("first performance") || haystack.includes("babruvahana")) {
    return Drama;
  }
  if (haystack.includes("live music") || haystack.includes("music")) {
    return Music4;
  }
  if (haystack.includes("training") || haystack.includes("kalakendra")) {
    return GraduationCap;
  }
  if (haystack.includes("english") || haystack.includes("language")) {
    return Languages;
  }
  if (haystack.includes("registered") || haystack.includes("e.v.")) {
    return Building2;
  }
  if (
    haystack.includes("annual") ||
    haystack.includes("sankranthi") ||
    haystack.includes("film") ||
    haystack.includes("academia")
  ) {
    return Award;
  }
  if (haystack.includes("official name") || haystack.includes("paris")) {
    return Users;
  }
  if (haystack.includes("online") || haystack.includes("pandemic")) {
    return Globe;
  }
  if (
    haystack.includes("finland") ||
    haystack.includes("europe") ||
    haystack.includes("spain") ||
    haystack.includes("denmark")
  ) {
    return Globe2;
  }
  if (haystack.includes("germany") || haystack.includes("berlin")) {
    return MapPin;
  }
  return Sparkles;
}

interface OurJourneyTimelineProps {
  milestones: ReadonlyArray<PublicMilestoneItem>;
}

export function OurJourneyTimeline({ milestones }: OurJourneyTimelineProps) {
  const prefersReducedMotion = useReducedMotion();

  if (milestones.length === 0) {
    return null;
  }

  const motionProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.5, ease: [0.2, 0.7, 0.2, 1] as const },
      };

  return (
    <div className="mt-16 relative md:max-w-2xl md:mx-auto lg:max-w-none">
      <div className="absolute left-4 top-0 bottom-0 w-px bg-linear-to-b from-saffron via-saffron/60 to-forest-deep/10 lg:left-1/2 lg:-translate-x-1/2" />
      <div className="space-y-8 md:space-y-10">
        {/* Mobile & tablet single-column timeline */}
        <div className="lg:hidden flex flex-col gap-5">
          {milestones.map((milestone) => {
            const Icon = pickMilestoneIcon(milestone);

            return (
              <motion.div
                key={milestone.id}
                {...motionProps}
                className="relative"
              >
                <div className="ml-8">
                  <div className="absolute left-4 -translate-x-1/2 top-4 h-4 w-4 rounded-full border-4 border-cream bg-saffron shadow-[0_0_0_6px_rgba(218,165,32,0.18)]" />
                  <div className="ml-4">
                    <BrandCard
                      variant="cream"
                      className="p-6 md:p-7 hover-lift relative overflow-hidden"
                    >
                      <div className="absolute right-4 top-4 h-16 w-16 rounded-full bg-saffron/10 blur-2xl" />
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-saffron/25 bg-saffron/10 text-saffron">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="mb-2 inline-flex items-center rounded-full border-[1.5px] border-[#B8863B] bg-[#FAF6EE] px-3 py-1 font-serif text-base font-semibold leading-tight tracking-wide tabular-nums text-[#7A1F2B]">
                            {milestone.dateLabel}
                          </span>
                          <h3 className="font-serif text-2xl text-forest-deep leading-tight break-words">
                            {milestone.title}
                          </h3>
                          <p className="mt-3 text-sm md:text-base text-ink-soft leading-relaxed whitespace-pre-line break-words">
                            {milestone.description}
                          </p>
                        </div>
                      </div>
                    </BrandCard>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Desktop alternating timeline */}
        <div className="hidden lg:block space-y-6">
          {milestones.map((milestone, index) => {
            const Icon = pickMilestoneIcon(milestone);
            const isLeft = index % 2 === 0;

            return (
              <motion.div
                key={milestone.id}
                {...motionProps}
                className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-8 lg:gap-10"
              >
                {isLeft ? (
                  <div className="flex justify-end pr-8">
                    <BrandCard
                      variant="cream"
                      className="w-full max-w-lg p-6 hover-lift relative overflow-hidden"
                    >
                      <div className="absolute right-4 top-4 h-16 w-16 rounded-full bg-saffron/10 blur-2xl" />
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-saffron/25 bg-saffron/10 text-saffron">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-2xl text-forest-deep leading-tight break-words">
                            {milestone.title}
                          </h3>
                          <p className="mt-3 text-sm md:text-base text-ink-soft leading-relaxed whitespace-pre-line break-words">
                            {milestone.description}
                          </p>
                        </div>
                      </div>
                    </BrandCard>
                  </div>
                ) : (
                  <div className="flex items-center justify-end pr-8">
                    <span className="inline-flex items-center rounded-full border-[1.5px] border-[#B8863B] bg-[#FFFFFF] px-3 py-1 lg:px-4 lg:py-1.5 font-serif text-base lg:text-lg font-semibold leading-tight tracking-wide tabular-nums text-[#7A1F2B] shadow-sm">
                      {milestone.dateLabel}
                    </span>
                  </div>
                )}

                <div className="relative flex h-full items-center justify-center">
                  <div className="h-4 w-4 rounded-full border-4 border-cream bg-saffron shadow-[0_0_0_6px_rgba(218,165,32,0.18)]" />
                </div>

                {isLeft ? (
                  <div className="flex items-center justify-start pl-8">
                    <span className="inline-flex items-center rounded-full border-[1.5px] border-[#B8863B] bg-[#FFFFFF] px-3 py-1 lg:px-4 lg:py-1.5 font-serif text-base lg:text-lg font-semibold leading-tight tracking-wide tabular-nums text-[#7A1F2B] shadow-sm">
                      {milestone.dateLabel}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-start pl-8">
                    <BrandCard
                      variant="cream"
                      className="w-full max-w-lg p-6 hover-lift relative overflow-hidden"
                    >
                      <div className="absolute right-4 top-4 h-16 w-16 rounded-full bg-saffron/10 blur-2xl" />
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-saffron/25 bg-saffron/10 text-saffron">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-2xl text-forest-deep leading-tight break-words">
                            {milestone.title}
                          </h3>
                          <p className="mt-3 text-sm md:text-base text-ink-soft leading-relaxed whitespace-pre-line break-words">
                            {milestone.description}
                          </p>
                        </div>
                      </div>
                    </BrandCard>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
