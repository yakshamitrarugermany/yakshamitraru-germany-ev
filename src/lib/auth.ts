import { getAppBaseUrl } from "@/lib/app-url";
import { sendPasswordResetEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

const PASSWORD_RESET_TOKEN_EXPIRES_IN_SECONDS = 60 * 60;

const betterAuthUrl = process.env.BETTER_AUTH_URL?.trim();
const vercelEnv = process.env.VERCEL_ENV?.trim();
const vercelBranchUrl = process.env.VERCEL_BRANCH_URL?.trim();
const vercelUrl = process.env.VERCEL_URL?.trim();
const isVercelPreview = vercelEnv === "preview";

const baseURL = getAppBaseUrl();

const trustedOrigins = Array.from(
  new Set(
    [
      betterAuthUrl,
      ...(isVercelPreview
        ? [
            vercelBranchUrl ? `https://${vercelBranchUrl}` : undefined,
            vercelUrl ? `https://${vercelUrl}` : undefined,
          ]
        : []),
    ].filter((origin): origin is string => Boolean(origin)),
  ),
);

export const auth = betterAuth({
  baseURL,
  trustedOrigins,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    resetPasswordTokenExpiresIn: PASSWORD_RESET_TOKEN_EXPIRES_IN_SECONDS,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: url,
      });
    },
  },
  rateLimit: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "MEMBER",
        input: false,
      },
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
