import { AdminTestimonialForm } from "@/components/admin/AdminTestimonialForm";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Add Testimonial",
};

export default async function NewAdminTestimonialPage() {
  await requireAdmin();

  return (
    <section className="space-y-6 max-w-3xl">
      <div>
        <Link
          href="/admin/testimonials"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-deep transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to testimonials
        </Link>
        <p className="eyebrow text-ink-soft mt-4">Admin / Testimonials</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Add Testimonial
        </h2>
      </div>

      <AdminTestimonialForm />
    </section>
  );
}
