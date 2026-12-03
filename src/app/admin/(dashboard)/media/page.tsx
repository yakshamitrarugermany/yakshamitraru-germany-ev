import { AdminPlaceholder } from "@/components/admin/AdminPlaceholder";
import { requireAdmin } from "@/lib/require-admin";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Media",
};

export default async function AdminMediaPage() {
  await requireAdmin();

  return (
    <AdminPlaceholder
      section="Media"
      description="Photo uploads, gallery curation, and video embeds will be managed here soon."
    />
  );
}
