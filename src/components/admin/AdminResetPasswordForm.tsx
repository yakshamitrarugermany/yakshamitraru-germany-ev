"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .max(128, "Password must be at most 128 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

interface AdminResetPasswordFormProps {
  token: string | null;
  initialStatus: "valid" | "invalid";
}

export function AdminResetPasswordForm({
  token,
  initialStatus,
}: AdminResetPasswordFormProps) {
  const [status, setStatus] = useState<"valid" | "invalid" | "success">(
    initialStatus,
  );
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ResetPasswordValues) {
    if (!token) {
      setStatus("invalid");
      return;
    }

    setFormError(null);

    try {
      const result = await authClient.resetPassword({
        newPassword: values.newPassword,
        token,
      });

      if (result.error) {
        const code = result.error.code;
        if (
          code === "INVALID_TOKEN" ||
          code === "TOKEN_EXPIRED" ||
          code === "USER_NOT_FOUND"
        ) {
          setStatus("invalid");
          return;
        }
        if (result.error.status === 429) {
          setFormError(
            "Too many attempts. Please wait a moment and try again.",
          );
          return;
        }
        if (code === "PASSWORD_TOO_SHORT") {
          setFormError("Password must be at least 12 characters.");
          return;
        }
        setFormError(
          "Could not reset your password right now. Please try again.",
        );
        return;
      }

      setStatus("success");
    } catch {
      setFormError(
        "Could not reset your password right now. Please try again.",
      );
    }
  }

  if (status === "invalid") {
    return (
      <div className="space-y-6">
        <div
          role="alert"
          className="rounded-md border border-crimson/30 bg-crimson/5 p-4 text-sm text-crimson flex items-start gap-3"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            This password reset link is invalid or has expired. Reset links
            expire after 1 hour and can only be used once.
          </p>
        </div>

        <div className="space-y-3">
          <Button asChild variant="forest" size="lg" className="w-full">
            <Link href="/admin/forgot-password">Request a new reset link</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/admin/login">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (status === "success") {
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
          <p className="leading-relaxed">
            Your password has been updated. You can now sign in with your new
            password.
          </p>
        </div>

        <Button asChild variant="forest" size="lg" className="w-full">
          <Link href="/admin/login">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <p className="text-sm text-ink-soft leading-relaxed">
        Choose a new password of at least 12 characters for your admin account.
      </p>

      <div>
        <label
          htmlFor="reset-new-password"
          className="eyebrow text-ink-soft block mb-1.5"
        >
          New password
        </label>
        <input
          id="reset-new-password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 12 characters"
          aria-invalid={errors.newPassword ? true : undefined}
          aria-describedby={
            errors.newPassword ? "reset-new-password-error" : undefined
          }
          className="w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-forest-deep focus:outline-none transition-colors"
          {...register("newPassword")}
        />
        {errors.newPassword && (
          <p
            id="reset-new-password-error"
            className="mt-1.5 text-xs text-crimson"
          >
            {errors.newPassword.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="reset-confirm-password"
          className="eyebrow text-ink-soft block mb-1.5"
        >
          Confirm new password
        </label>
        <input
          id="reset-confirm-password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          aria-describedby={
            errors.confirmPassword ? "reset-confirm-password-error" : undefined
          }
          className="w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-forest-deep focus:outline-none transition-colors"
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p
            id="reset-confirm-password-error"
            className="mt-1.5 text-xs text-crimson"
          >
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-crimson/30 bg-crimson/5 px-3.5 py-2.5 text-sm text-crimson"
        >
          {formError}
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
            Updating password…
          </>
        ) : (
          "Set new password"
        )}
      </Button>
    </form>
  );
}
