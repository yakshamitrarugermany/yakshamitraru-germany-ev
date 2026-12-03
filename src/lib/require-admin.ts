import { auth, type AuthSession } from "@/lib/auth";
import { logDbError } from "@/lib/db-error";
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { cache } from "react";

const getAdminSession = cache(async (): Promise<AuthSession | null> => {
  const requestHeaders = await headers();
  try {
    return await auth.api.getSession({
      headers: requestHeaders,
    });
  } catch (err) {
    unstable_rethrow(err);
    logDbError("admin/auth", "Failed to verify admin session.", err);
    throw new Error("Database unavailable");
  }
});

export async function requireAdmin(): Promise<AuthSession> {
  const session = await getAdminSession();
  if (!session || session.user.role !== "ADMIN") {
    redirect("/admin/login");
  }
  return session;
}
