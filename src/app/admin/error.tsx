"use client";

import { ErrorPage } from "@/components/site/ErrorPage";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("[admin-error-boundary]", { digest: error.digest ?? null });
  }, [error.digest]);

  function handleRetry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return <ErrorPage variant="error" onRetry={handleRetry} homeHref="/admin" />;
}
