import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Chip — Pill-shaped selectable filter chip.
 * Extracted from gallery.tsx.
 */
export function Chip({
  active = false,
  children,
  className,
  ...props
}: {
  active?: boolean;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "whitespace-nowrap rounded-full px-4 py-2 text-sm border-[1.5px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active
          ? "bg-saffron text-forest-deep border-saffron font-medium hover:bg-saffron/85"
          : "bg-transparent text-ink border-saffron-deep/75 hover:bg-saffron/18 hover:border-saffron-deep hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}
