import { auth } from "@/lib/auth";
import { signCloudinaryUploadParams } from "@/lib/cloudinary";
import type { CloudinaryUploadScope } from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import { NextResponse, type NextRequest } from "next/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

export async function POST(request: NextRequest) {
  let session;
  try {
    session = await auth.api.getSession({
      headers: request.headers,
    });
  } catch (err) {
    logDbError("admin/cloudinary-sign", "Failed to verify admin session.", err);
    return NextResponse.json(
      { error: "Unable to verify session right now." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  if (session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden. Admin access required." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  let scope: CloudinaryUploadScope = "events";
  try {
    const body = (await request.json().catch(() => null)) as {
      scope?: unknown;
    } | null;
    if (body?.scope === "artists") {
      scope = "artists";
    }
  } catch {
    scope = "events";
  }

  try {
    const signed = signCloudinaryUploadParams(scope);
    return NextResponse.json(signed, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    logDbError(
      "admin/cloudinary-sign",
      "Failed to sign Cloudinary upload parameters.",
      err,
    );
    return NextResponse.json(
      { error: "Image uploads are not configured on the server." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
