import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { SectionHeader } from "@/components/site/Section";
import type { PublicEventVideo } from "@/lib/public-events";
import { ArrowUpRight, Play } from "lucide-react";

interface EventVideosSectionProps {
  videos: ReadonlyArray<PublicEventVideo>;
  eventTitle: string;
}

export function EventVideosSection({
  videos,
  eventTitle,
}: EventVideosSectionProps) {
  if (videos.length === 0) {
    return null;
  }

  return (
    <section id="videos">
      <div className="container-page">
        <div className="mb-6 md:mb-8">
          <SectionHeader eyebrow="Watch" title="Videos" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
          {videos.map((video, index) => {
            const accessibleLabel = video.title
              ? `Watch "${video.title}" on ${video.providerLabel} (opens in a new tab)`
              : `Watch ${video.providerLabel} video ${index + 1} from ${eventTitle} (opens in a new tab)`;

            return (
              <a
                key={video.id}
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={accessibleLabel}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-300 hover:border-saffron-deep/60 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-forest-deep/15">
                  <CloudinaryImage
                    src={video.thumbnailUrl}
                    alt={video.alt}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-forest-deep/25 transition-colors duration-300 group-hover:bg-forest-deep/15"
                  />
                  <span className="absolute top-3 left-3 inline-flex items-center rounded-full border border-cream/25 bg-forest-deep/80 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-cream">
                    {video.providerLabel}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 grid place-items-center"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-saffron text-forest-deep shadow-lg transition-transform duration-300 group-hover:scale-110">
                      <Play className="h-5 w-5 fill-current translate-x-0.5" />
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    {video.title && (
                      <p className="text-sm font-medium text-forest-deep line-clamp-2 leading-snug">
                        {video.title}
                      </p>
                    )}
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-soft group-hover:text-forest-deep transition-colors">
                      Watch on {video.providerLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
