"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

const GENERIC_CONFIRMATION =
  "If an account exists for this address, we have sent a reset link.";

export function AdminForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setRateLimitError(null);

    try {
      const result = await authClient.requestPasswordReset({
        email: values.email.trim().toLowerCase(),
        redirectTo: "/admin/reset-password",
      });

      if (result.error?.status === 429) {
        setRateLimitError(
          "Too many requests. Please wait a moment and try again.",
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setSubmitted(true);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-6">
        <div
          role="status"
          className="rounded-md border border-forest-deep/20 bg-forest-deep/5 p-4 text-sm text-foreground flex items-start gap-3"
        >
          <CheckCircle2
            className="h-5 w-5 text-forest-deep shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="leading-relaxed">{GENERIC_CONFIRMATION}</p>
        </div>

        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href="/admin/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <p className="text-sm text-ink-soft leading-relaxed">
        Enter the email address for your admin account and we will send you a
        link to reset your password.
      </p>

      <div>
        <label
          htmlFor="forgot-email"
          className="eyebrow text-ink-soft block mb-1.5"
        >
          Email
        </label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          placeholder="admin@yakshamitraru.de"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "forgot-email-error" : undefined}
          className="w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-forest-deep focus:outline-none transition-colors"
          {...register("email")}
        />
        {errors.email && (
          <p id="forgot-email-error" className="mt-1.5 text-xs text-crimson">
            {errors.email.message}
          </p>
        )}
      </div>

      {rateLimitError && (
        <div
          role="alert"
          className="rounded-md border border-crimson/30 bg-crimson/5 px-3.5 py-2.5 text-sm text-crimson"
        >
          {rateLimitError}
        </div>
      )}

      <Button
        type="submit"
        variant="forest"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending…
          </>
        ) : (
          "Send reset link"
        )}
      </Button>

      <div className="text-center pt-1">
        <Link
          href="/admin/login"
          className="text-sm text-ink-soft hover:text-forest-deep underline-offset-4 hover:underline transition-colors"
        >
          Back to sign in
        </Link>
      </div>
    </form>
  );
}
