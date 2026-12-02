"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useEffect, useRef } from "react";

export type ErrorPageVariant = "error" | "not-found";

export interface ErrorPageProps {
  variant: ErrorPageVariant;
  onRetry?: () => void;
  homeHref?: string;
}

const COPY: Record<ErrorPageVariant, { heading: string; description: string }> = {
  error: {
    heading: "Something went wrong",
    description: "Please try again.",
  },
  "not-found": {
    heading: "Page not found",
    description: "We couldn't find the page you're looking for.",
  },
};

export function ErrorPage({
  variant,
  onRetry,
  homeHref = "/",
}: ErrorPageProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const copy = COPY[variant];

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  function handleRetry() {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  }

  return (
    <section className="flex min-h-[60dvh] w-full flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6 md:py-24 text-center">
      <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-2xl border border-border bg-card/70 px-6 py-12 sm:px-10 sm:py-14 shadow-xs">
        <span className="hairline bg-saffron mb-6" aria-hidden="true" />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] tracking-[-0.025em] text-forest-deep text-balance outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-4 focus-visible:ring-offset-background rounded-sm"
        >
          {copy.heading}
        </h1>
        <p className="mt-4 font-sans text-base sm:text-lg leading-relaxed text-ink-soft text-balance">
          {copy.description}
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          {variant === "error" ? (
            <>
              <Button
                type="button"
                variant="forest"
                size="lg"
                onClick={handleRetry}
                className="w-full sm:w-auto"
              >
                Try again
              </Button>
              <Button
                asChild
                variant="outline-ink"
                size="lg"
                className="w-full sm:w-auto"
              >
                <Link href={homeHref}>Go home</Link>
              </Button>
            </>
          ) : (
            <Button
              asChild
              variant="forest"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Link href={homeHref}>Go home</Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
