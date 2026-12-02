import { AdminShell } from "@/components/admin/AdminShell";
import { auth } from "@/lib/auth";
import { logDbError } from "@/lib/db-error";
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const requestHeaders = await headers();
  let session;
  try {
    session = await auth.api.getSession({
      headers: requestHeaders,
    });
  } catch (err) {
    unstable_rethrow(err);
    logDbError("admin/layout", "Failed to verify admin session.", err);
    throw new Error("Database unavailable");
  }

  if (!session || session.user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
    >
      {children}
    </AdminShell>
  );
}
