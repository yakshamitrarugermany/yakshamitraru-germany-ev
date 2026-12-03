import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

function decodeBasicAuth(encoded: string): string | null {
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function safeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);

  if (aBytes.length !== bBytes.length) {
    return false;
  }

  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }

  return diff === 0;
}

function isValidBasicAuth(
  authHeader: string | null,
  expectedUser: string,
  expectedPassword: string,
): boolean {
  if (!authHeader) {
    return false;
  }

  const match = authHeader.match(/^Basic\s+(\S+)$/i);
  if (!match) {
    return false;
  }

  const decoded = decodeBasicAuth(match[1]);
  if (decoded === null) {
    return false;
  }

  const colonIndex = decoded.indexOf(":");
  if (colonIndex === -1) {
    return false;
  }

  const user = decoded.slice(0, colonIndex);
  const password = decoded.slice(colonIndex + 1);
  const userMatches = safeEqual(user, expectedUser);
  const passwordMatches = safeEqual(password, expectedPassword);

  return userMatches && passwordMatches;
}

const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
] as const;

function isPublicAdminPath(pathname: string): boolean {
  return PUBLIC_ADMIN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isResetPasswordPath(pathname: string): boolean {
  return (
    pathname === "/admin/reset-password" ||
    pathname.startsWith("/admin/reset-password/") ||
    pathname.startsWith("/api/auth/reset-password/")
  );
}

export function proxy(request: NextRequest) {
  const previewPassword = process.env.PREVIEW_PASSWORD;
  if (previewPassword) {
    const previewUser = process.env.PREVIEW_USER || "preview";
    const authHeader = request.headers.get("authorization");

    if (!isValidBasicAuth(authHeader, previewUser, previewPassword)) {
      return new NextResponse("Authentication required", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Preview"',
        },
      });
    }
  }

  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (isPublicAdminPath(pathname)) {
      const response = NextResponse.next();
      if (isResetPasswordPath(pathname)) {
        response.headers.set("Referrer-Policy", "no-referrer");
      }
      return response;
    }

    const sessionCookie = getSessionCookie(request);
    if (!sessionCookie) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  const response = NextResponse.next();
  if (isResetPasswordPath(pathname)) {
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico).*)",
  ],
};
