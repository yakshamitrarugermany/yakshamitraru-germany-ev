import { CloudinaryImage } from "@/components/site/CloudinaryImage";
import { getArtistInitials } from "@/lib/artists-utils";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { BrandCard } from "./BrandCard";

export interface ArtistCardProps {
  name: string;
  role?: string | null;
  image?: string | null;
  imageAlt?: string | null;
  href?: string;
}

export function ArtistCard({
  name,
  image,
  imageAlt,
  href,
}: ArtistCardProps) {
  const resolvedAlt = imageAlt?.trim() || name;
  const initials = getArtistInitials(name);

  const cardContent = (
    <BrandCard
      variant="forest"
      interactive={Boolean(href)}
      className="flex h-full flex-col overflow-hidden"
    >
      <div className="relative aspect-4/5 w-full overflow-hidden bg-forest-deep">
        {image ? (
          <CloudinaryImage
            src={image}
            alt={resolvedAlt}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
            className="object-cover object-top transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid h-full w-full place-items-center bg-forest-deep font-serif text-5xl sm:text-6xl font-medium tracking-wide text-cream/85"
          >
            {initials}
          </div>
        )}

        {href && (
          <div className="pointer-events-none absolute inset-0 flex items-end bg-linear-to-t from-forest-deep/90 via-forest-deep/30 to-transparent p-4 opacity-0 transition-opacity duration-300 motion-reduce:transition-none group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron/45 bg-forest-deep/85 px-3.5 py-1.5 text-xs font-medium tracking-wide text-saffron shadow-md backdrop-blur-sm">
              <span>Know more about this artist</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-4 sm:px-5 sm:py-5 text-center">
        <h3 className="font-serif text-xl sm:text-2xl leading-snug text-cream transition-colors duration-300 motion-reduce:transition-none group-hover:text-saffron group-focus-visible:text-saffron break-words">
          {name}
        </h3>
      </div>
    </BrandCard>
  );

  if (!href) {
    return cardContent;
  }

  return (
    <Link
      href={href}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
    >
      {cardContent}
    </Link>
  );
}
