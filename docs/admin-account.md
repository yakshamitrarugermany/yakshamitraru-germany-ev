# Admin Account & Password Reset

The team shares **one** administrator account for **Yakshamitraru Germany e.V.** Public signup is disabled, and there is no in-app user management screen.

---

## Storing the Shared Password

- Always store the shared admin password in a **password manager** (such as Bitwarden, 1Password, or KeePass) shared only with active team members who need admin access.
- **Never** share the password in chat messages, emails, screenshots, or commit it to Git.
- Use a strong unique password of at least **12 characters**.

---

## How the Forgot-Password Flow Works

1. Open `/admin/login` and click **Forgot password?** (`/admin/forgot-password`).
2. Enter the shared admin account's email address and submit.
3. For privacy, the page always displays the same generic confirmation (*"If an account exists for this address, we have sent a reset link."*) regardless of whether the email exists, and requests are protected by Better Auth's built-in rate limiter.
4. A plain-English reset email (no tracking) is sent to the admin account's email address via Resend (`src/emails/PasswordResetEmail.tsx`).
5. The reset link **expires after 1 hour** and **works once**. Opening it leads to `/admin/reset-password` (which sends `Referrer-Policy: no-referrer` and loads no third-party resources).
6. Enter a new password (minimum 12 characters) twice and submit.
7. Once saved, **all active sessions are immediately revoked**, signing everyone out across all devices, and the link cannot be reused.

---

## Changing the Password When Someone Leaves the Team

Whenever a team member leaves or no longer needs admin access:

1. Use the **Forgot password?** flow (`/admin/forgot-password`) with the shared admin email address.
2. Open the reset link from the admin inbox and set a new strong password (at least 12 characters).
3. Completing the reset **automatically signs everyone out** immediately (all existing sessions are revoked).
4. Update the new password in the team's **password manager** (never send it over chat or commit it to Git) and remove the departing person's access to both the password manager and the shared email inbox.

---

## Resend Test-Sender Limitation

Password reset emails are delivered via Resend (`src/lib/email.ts`) using `RESEND_API_KEY` and `RESEND_FROM_EMAIL`:

- While using Resend's test sender (`onboarding@resend.dev`) or before a custom domain is verified in Resend, **Resend only delivers emails to the email address that owns the Resend account**. Emails to any other address are rejected by Resend.
- Make sure either a verified custom domain is configured in `RESEND_FROM_EMAIL`, or (during testing) the admin account's email matches the Resend account owner's address.
- If Resend credentials are missing or Resend rejects delivery, the server logs a single line without personal data and does not crash.

---

## Preview Password Gate (`PREVIEW_PASSWORD`)

When `PREVIEW_PASSWORD` is configured on a client preview deployment, `src/proxy.ts` enforces HTTP Basic Auth across all routes — including `/admin/forgot-password`, `/admin/reset-password`, and `/api/auth/*`:

- Opening a password reset link on a protected preview first prompts the browser for the preview Basic Auth username and password.
- After entering the preview credentials, the browser automatically retries the same URL (keeping the reset token) and opens `/admin/reset-password` without needing an admin session.
- Automated email link scanners hitting a preview reset link are blocked with `401` before reaching the reset route.
