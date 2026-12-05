# Event Media & Image Management

Event cover images and event photo galleries are hosted on **Cloudinary** using signed direct browser uploads. The `CLOUDINARY_API_SECRET` is kept strictly on the server and is never exposed to the browser.

---

## Upload Limits & Rules

- **Allowed file types:** JPEG (`.jpg`, `.jpeg`), PNG (`.png`), and WebP (`.webp`)
- **Maximum file size:** **10 MB** per image (validated in the browser before upload)
- **Cloudinary folder:** `yakshamitraru/events`
- **Event cover image:** 1 per event, with optional **alt text** (defaults to `"Cover image for <event name>"` when left blank)
  - A real cover image is **required** to save an event with status **Published**.
  - **Draft** and **Archived** events may be saved without a cover image.
  - Existing events that still use the default placeholder (`/images/events/event1.jpg`) or have no cover continue to work on the website, and are flagged with a **No cover image** badge in `/admin/events`. A real cover image is required the next time they are saved as **Published**.
- **Event photos:** up to **20 photos** per event
  - **Caption** (`Media.title`) and **alt text** (`Media.altText`) are both optional; when alt text is left blank, it defaults to the caption if present, otherwise `"Photo <n> from <event name>"`.
  - Display order is controlled with the **Up** and **Down** buttons in the event form.
- **Event videos:** up to **12 videos** per event
  - Accepts **YouTube** or **Instagram** video links with a required uploaded thumbnail image (up to 10 MB, stored in Cloudinary), plus optional title/caption and thumbnail alt text.
  - Clicking a video card on the event page opens the YouTube or Instagram link in a new tab.
  - Removing a video, replacing its thumbnail, or deleting the event deletes the previous Cloudinary thumbnail after the database update succeeds.

---

## What Is Deleted and When

All Cloudinary assets are deleted by `public_id` from the server only after the corresponding database transaction succeeds:

1. **Replacing a saved cover image:** When you upload a new cover image and save the event, the previous saved cover image is deleted from Cloudinary.
2. **Removing a saved cover image:** When you remove the cover image and save the event (as Draft or Archived), the previous saved cover image is deleted from Cloudinary.
3. **Removing saved event photos:** When you remove one or more previously saved event photos and save the event, their `Media` rows are deleted from PostgreSQL and their assets are deleted from Cloudinary.
4. **Deleting an event:** Deleting an event removes the event, deletes its linked `Media` rows from PostgreSQL, and deletes both the event's cover image and its event photos from Cloudinary.

> **Failure handling:** If a Cloudinary deletion call fails (for example, due to a temporary network issue), the failure is logged on the server without personal data and does **not** block or roll back the admin action.

---

## Abandoned Uploads

Because images upload directly to Cloudinary as soon as you select them in the form (before clicking **Create event** or **Save changes**):

- If you upload an image and then **leave the page**, **click Cancel**, or **replace/remove a freshly uploaded image before saving**, that file has not yet been linked to the event in the database and will **stay in Cloudinary** under `yakshamitraru/events/`.
- Periodically review the `yakshamitraru/events` folder in the Cloudinary Media Library to delete any unreferenced test or abandoned uploads.

---

## Consent & Privacy Reminder (Photos of People)

Before uploading and publishing photos that show identifiable people — including **performers, guest artists, organisers, volunteers, or audience members** (especially children) — make sure **Yakshamitraru Germany e.V.** has appropriate **permission / consent** to publish those images on the website and social previews (Open Graph).

- Do not include sensitive personal information in image captions or alt text.
- If someone later withdraws consent or asks for a photo to be removed, remove it from the event in `/admin/events` and save immediately so the asset is deleted from both the website and Cloudinary.
