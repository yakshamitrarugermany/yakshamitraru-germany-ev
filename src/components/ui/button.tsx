import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:saturate-50 disabled:shadow-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-saffron text-forest-deep shadow hover:bg-saffron/85 active:bg-saffron/80 focus-visible:ring-ink focus-visible:ring-offset-cream",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 focus-visible:ring-crimson",
        outline:
          "border-[1.5px] border-saffron-deep bg-transparent text-ink shadow-xs hover:bg-saffron/18 hover:text-ink active:bg-saffron/25 focus-visible:ring-ink",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 focus-visible:ring-ink",
        ghost: "hover:bg-saffron/18 hover:text-ink focus-visible:ring-ink",
        link: "text-ink underline-offset-4 hover:underline focus-visible:ring-ink",
        saffron:
          "bg-saffron text-forest-deep shadow hover:bg-saffron/85 active:bg-saffron/80 focus-visible:ring-ink focus-visible:ring-offset-cream",
        crimson:
          "bg-crimson text-cream shadow hover:bg-crimson/90 focus-visible:ring-crimson",
        // "forest" now renders solid gold (matching the navbar "Book a performance" CTA).
        forest:
          "bg-saffron text-forest-deep shadow hover:bg-saffron/85 active:bg-saffron/80 focus-visible:ring-ink focus-visible:ring-offset-cream",
        "outline-cream":
          "border-[1.5px] border-cream/65 bg-transparent text-cream hover:bg-cream/15 hover:border-cream hover:text-cream active:bg-cream/20 focus-visible:ring-saffron focus-visible:ring-offset-forest-deep transition-colors",
        "outline-ink":
          "border-[1.5px] border-saffron-deep bg-transparent text-ink hover:bg-saffron/18 hover:text-ink active:bg-saffron/25 focus-visible:ring-ink transition-colors",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        xl: "h-12 rounded-md px-10 text-sm tracking-wide",
        pill: "h-11 rounded-full px-7 text-sm tracking-wide",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
