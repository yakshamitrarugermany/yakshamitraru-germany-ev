export function getAppBaseUrl(): string {
  const betterAuthUrl = process.env.BETTER_AUTH_URL?.trim();
  if (betterAuthUrl) return betterAuthUrl.replace(/\/+$/, "");

  const vercelEnv = process.env.VERCEL_ENV?.trim();
  const vercelBranchUrl = process.env.VERCEL_BRANCH_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();

  if (vercelEnv === "preview" && vercelBranchUrl) {
    return `https://${vercelBranchUrl.replace(/\/+$/, "")}`;
  }
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}
