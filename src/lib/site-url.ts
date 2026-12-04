export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const vercelProductionUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProductionUrl) {
    const host = vercelProductionUrl
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");
    return `https://${host}`;
  }

  return "http://localhost:3000";
}

export function toAbsoluteSiteUrl(path: string): string {
  if (!path || path === "/") {
    return getSiteUrl();
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}
