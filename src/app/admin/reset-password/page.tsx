import { AdminResetPasswordForm } from "@/components/admin/AdminResetPasswordForm";
import { logDbError } from "@/lib/db-error";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Image from "next/image";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}) {
  const resolved = await searchParams;
  const rawToken = Array.isArray(resolved.token)
    ? resolved.token[0]
    : resolved.token;
  const rawError = Array.isArray(resolved.error)
    ? resolved.error[0]
    : resolved.error;
  const token = rawToken?.trim() || null;

  let initialStatus: "valid" | "invalid" = "invalid";

  if (token && !rawError) {
    let verification;
    try {
      verification = await prisma.verification.findFirst({
        where: {
          identifier: `reset-password:${token}`,
        },
        orderBy: { createdAt: "desc" },
        select: {
          expiresAt: true,
        },
      });
    } catch (err) {
      logDbError(
        "admin/reset-password",
        "Failed to verify password reset token.",
        err,
      );
      throw new Error("Database unavailable");
    }

    if (verification && verification.expiresAt > new Date()) {
      initialStatus = "valid";
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center bg-background px-4 py-12 [&_input::placeholder]:text-muted-foreground/70 [&_textarea::placeholder]:text-muted-foreground/70">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 sm:p-10 shadow-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative h-12 w-12 overflow-hidden rounded-full bg-forest mb-4">
            <Image
              src="/images/logos/Yakshamitraru_e.V_Logo_Circle.png"
              alt="Yakshamitraru Germany e.V."
              fill
              className="object-cover"
            />
          </div>
          <p className="eyebrow text-ink-soft">Yakshamitraru Germany e.V.</p>
          <h1 className="mt-1.5 font-serif text-3xl text-forest-deep">
            Reset Password
          </h1>
        </div>

        <AdminResetPasswordForm
          token={initialStatus === "valid" ? token : null}
          initialStatus={initialStatus}
        />
      </div>
    </main>
  );
}
