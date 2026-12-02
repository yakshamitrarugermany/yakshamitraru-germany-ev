import { ErrorPage } from "@/components/site/ErrorPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found — Yakshamitraru Germany e.V.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return <ErrorPage variant="not-found" homeHref="/" />;
}
