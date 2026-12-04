# Managing & Moderating Testimonials

Reviews submitted through the **"Share your experience"** form on `/testimonials` are saved in PostgreSQL with `status = 'PENDING'` (shown as **Draft** in the admin panel) and `source = 'WEBSITE'`. They never appear publicly until an administrator publishes them.

The admin UI displays statuses using the same terminology as Events while keeping the underlying `TestimonialStatus` enum unchanged:

| Database status | Admin label | Visible publicly? |
| --- | --- | --- |
| `PENDING` | **Draft** | No |
| `APPROVED` | **Published** | Yes (`/` and `/testimonials`) |
| `REJECTED` | **Archived** | No |

---

## Admin Panel Workflow (`/admin/testimonials`)

1. Sign in at `/admin/login` with an administrator account and open **Testimonials** in the sidebar.
   - The admin dashboard's **New website reviews** card counts draft reviews submitted from the public website (`status = 'PENDING'` and `source = 'WEBSITE'`) and links directly to `/admin/testimonials?tab=draft`.
2. Reviews are grouped into three tabs with live counts:
   - **Draft** (default tab whenever draft reviews exist)
   - **Published** (default tab when no draft reviews exist)
   - **Archived**
3. Each card shows the reviewer's name, status badge (**Draft**, **Published**, or **Archived**), a **New from website** badge for website submissions waiting in **Draft** (`status = 'PENDING'` and `source = 'WEBSITE'`), role, event/venue, location, language, submission date (`Europe/Berlin`), full review text (clamped with **Show more** for long entries), and their **email address (admin only — never shown publicly)**.

### Publishing a review

- On the **Draft** or **Archived** tab, click **Publish**.
- The review's status is set to `APPROVED` and its `sortOrder` is set to the highest current published `sortOrder + 1` in a transaction, so newly published reviews appear at the **end** of the published list on `/` and `/testimonials`.

### Reordering published reviews

- On the **Published** tab, reviews are listed in their exact public display order (`sortOrder` ascending, then `createdAt` ascending).
- Click **Move up** or **Move down** to swap a review with its neighbour. The action renumbers the published list sequentially (`1..n`) in a single database transaction and updates `/` and `/testimonials` immediately.

### Moving to draft or archiving

- On **Draft**, click **Archive** to move a review to the **Archived** tab (`status = 'REJECTED'`, `sortOrder = 0`).
- On **Published**, click **Move to draft** (`status = 'PENDING'`) or **Archive** (`status = 'REJECTED'`) to immediately remove a review from `/` and `/testimonials`. Leaving **Published** resets its `sortOrder` to `0` and renumbers the remaining published reviews (`1..n`) in one transaction.
- On **Archived**, click **Publish** or **Move to draft** to restore a review.

### Adding a testimonial from the admin panel

- Click **Add testimonial** on `/admin/testimonials` (`/admin/testimonials/new`) to add a review collected offline (only add testimonials you have permission to publish).
- Admin-added testimonials are stored with `source = 'ADMIN'` and `consentGiven = true`, defaulting to **Draft** (`PENDING`) unless **Published** or **Archived** is selected. Publishing appends `sortOrder = max + 1` in a transaction.
- Language (`kn` or `en`) is detected automatically on creation and can be adjusted afterwards via **Edit**.
- The text editor supports **Bold**, *Italic* (via toolbar or `Ctrl/Cmd+B` and `Ctrl/Cmd+I`), and paragraphs. Formatting is stored as plain text with `**bold**` and `*italic*` markers, with the 30–1500 character limit counted on visible text.

### Editing a testimonial

- Click **Edit** on any review (**Draft**, **Published**, or **Archived**) to update the reviewer's displayed name (2–100 characters), affiliation (up to 150 characters), role, event or venue (up to 120 characters), city, country, language (`English`, `Deutsch`, `Kannada`), and review text (with **Bold**, *Italic*, and paragraphs). Saving overwrites the review directly and takes effect immediately on `/` and `/testimonials`.

### Permanently deleting a review

- Click **Delete** on any tab and confirm in the dialog.
- Deletion permanently removes the row (including the reviewer's email address) from the database and, if the deleted review was **Published**, renumbers the remaining published reviews (`1..n`).

---

## Privacy & GDPR Data Minimisation

- **Email addresses are personal data:** Reviewer email addresses are visible only to signed-in admins inside `/admin/testimonials` and are **never** queried or rendered on `/testimonials` or any other public page.
- **No tracking data:** IP addresses, user agents, and browser fingerprints are intentionally not stored.
- **Delete archived reviews regularly:** Permanently delete **Archived** or spam reviews after a reasonable review period so personal email addresses are not retained longer than necessary.
- **Honour deletion requests:** If a reviewer asks for their published or submitted review to be removed, locate it in `/admin/testimonials` and permanently **Delete** it promptly to fulfil GDPR erasure obligations.
