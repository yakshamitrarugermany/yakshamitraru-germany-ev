import { AdminMilestoneForm } from "@/components/admin/AdminMilestoneForm";
import { requireAdmin } from "@/lib/require-admin";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Add milestone",
};

export default async function AdminNewMilestonePage() {
  await requireAdmin();

  return (
    <section className="space-y-6">
      <div>
        <Link
          href="/admin/our-journey"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-forest-deep transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Our Journey
        </Link>
        <p className="mt-3 eyebrow text-ink-soft">Admin / Our Journey / New</p>
        <h2 className="mt-1 font-serif text-3xl text-forest-deep">
          Add milestone
        </h2>
      </div>

      <AdminMilestoneForm mode="create" />
    </section>
  );
}
