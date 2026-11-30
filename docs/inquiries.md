# Inquiries & Admin Inbox

This document explains how public inquiries work for **Yakshamitraru Germany e.V.**, how administrators manage them in `/admin/inquiries`, and how to handle retention and GDPR erasure requests.

## How Inquiries Flow

1. **Submission & Topics**:
   - Visitors submit the unified enquiry form (`EnquiryForm`) on `/contact` or via the booking section (`BookSection`) on the home page and `/events`.
   - The first required field is **"What is your enquiry about?"** (`topic`), with three options:
     - **Host a performance or event** (`hosting` → `EVENT_BOOKING`): requires **City or venue** (2–120 characters) and shows optional booking fields (organisation, event type, preferred date, audience size).
     - **Ask about an upcoming event** (`event_question` → `EVENT_QUESTION`): requires selecting an event from **"Which event?"**, listing `PUBLISHED` events dated today or later (`Europe/Berlin` calendar date), soonest first, formatted as `<event name> · <date> · <city>`. This option is hidden completely when no upcoming published events exist.
     - **Something else** (`other` → `GENERAL`): collects only the common fields (name, email, phone with country code, message, and consent).
   - **URL & Section Defaults**:
     - `/contact?event=<slug>` preselects **Ask about an upcoming event** with that event chosen if it is `PUBLISHED` and upcoming (`Europe/Berlin`); past, draft, archived, or unknown slugs are ignored.
     - `/contact?topic=hosting` preselects **Host a performance or event**.
     - `/contact` with no query parameters preselects nothing.
     - The home page and `/events` booking sections default to **Host a performance or event**.
2. **Validation & Abuse Protection**:
   - Inputs are re-validated in the server action (`src/app/contact/actions.ts`) with a strict Zod discriminated union on `topic`. Forged combinations (such as sending `eventId` with `topic: "other"` or booking fields with `topic: "event_question"`) are rejected, and fields outside the chosen topic are never stored.
   - For `event_question`, the server verifies that the referenced `eventId` exists, has status `PUBLISHED`, and has `startDate >= today` in `Europe/Berlin`.
   - Phone is a required form field with a country code selector (default Germany, `DE +49`), validated leniently (`isPossiblePhoneNumber`), and stored in E.164 format (for example `+4917634690281`).
   - A hidden honeypot field silently discards bot submissions without saving or sending email.
   - Each email address is limited to 5 inquiries per 24 hours.
3. **Database Storage First**:
   - Every valid inquiry is stored in Supabase Postgres (`Inquiry` table) with initial status `NEW` and server-assigned `type`: `EVENT_BOOKING`, `EVENT_QUESTION`, or `GENERAL`.
4. **Transactional Emails (Resend + React Email)**:
   - **Visitor confirmation**: Generic confirmation sent to the inquirer thanking them, repeating their message, confirming the team will reply as soon as possible, and noting that their details are used only to answer the inquiry. `Reply-To` is set to `INQUIRY_NOTIFY_EMAIL` when configured.
   - **Team notification**: Sent to `INQUIRY_NOTIFY_EMAIL` (when set) with subject `"New inquiry: Hosting request"`, `"New inquiry: Event question"`, or `"New inquiry: General"`, including the relevant details (and the linked event name for event questions) plus a direct link to `/admin/inquiries/<id>`. `Reply-To` is set to the visitor's email address so you can reply directly from your inbox.
   - If `RESEND_API_KEY` or `RESEND_FROM_EMAIL` is missing, or if Resend fails temporarily, the inquiry still remains safely saved in `/admin/inquiries`.

## Managing Status in `/admin/inquiries`

1. Sign in at `/admin/login` and open **Inquiries** in the admin sidebar.
2. Filter the inbox by **Status** (`New`, `Contacted`, `Closed`) and/or **Type** (`Hosting request`, `Event question`, `General`). Inquiries are listed newest first with timestamps shown in `Europe/Berlin`.
3. Click an inquiry's name or **View** to open its detail page (`/admin/inquiries/[id]`), which shows the inquiry type, all submitted details, and the linked event (for event questions).
4. Click **Reply by email** to open your email client pre-addressed to the visitor.
5. Change the **Status** dropdown (`New` → `Contacted` → `Closed`). Changes save immediately.

## Retention Policy (Recommendation)

To follow GDPR data-minimization principles, review closed inquiries periodically and **delete `CLOSED` inquiries after 6 to 12 months** unless there is a documented legal or contractual reason to keep them (for example, an active booking contract or statutory bookkeeping obligations handled outside this inbox).

## Handling a GDPR Deletion (Erasure) Request

If a visitor asks for their inquiry data to be deleted:

1. Open `/admin/inquiries` and locate all inquiries submitted by that visitor's email address (check all statuses: `New`, `Contacted`, and `Closed`).
2. Open each matching inquiry (`/admin/inquiries/[id]`).
3. Click **Delete** and confirm in the dialog. This permanently removes the row from the database.
4. Also delete any corresponding email threads or notification copies from your email inbox (e.g., `INQUIRY_NOTIFY_EMAIL`), and confirm back to the requester that their personal data has been erased.
