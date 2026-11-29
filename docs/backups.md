# Local Database Backups

The Supabase free plan does **not** include automatic backups. Use the local backup script to take point-in-time exports of application data to your machine.

## How to run

Make sure your local `.env` has a valid `DATABASE_URL`, then run:

```bash
npm run backup-db
```

This exports the content tables:

- `Event`
- `EventArtist` (when the table exists)
- `Media`
- `Testimonial`

To also include visitor inquiries (`Inquiry`), pass `--include-inquiries`:

```bash
npm run backup-db -- --include-inquiries
```

`Inquiry` is excluded by default because it contains visitors' personal contact data (names, emails, phone numbers, and messages).

Authentication tables (`user`, `session`, `account`, `verification`) are **never** exported because they contain password hashes and session tokens.

## Where backup files go

Each run creates a new timestamped folder such as:

```text
yakshamitraru-backup-2026-11-29-1730/
  Event.json
  Event.csv
  EventArtist.json
  EventArtist.csv
  Media.json
  Media.csv
  Testimonial.json
  Testimonial.csv
  README.txt
```

- If `BACKUP_DIR` is set in `.env` (or your shell environment), backups are written inside that directory.
- If `BACKUP_DIR` is empty or unset, backups default to `~/yakshamitraru-backups` (a `yakshamitraru-backups` folder in your user home directory).
- Each table is written as both `.json` (for lossless re-import) and `.csv` (UTF-8 with BOM so Excel displays German umlauts and Kannada script correctly).
- **Safety checks:** the script refuses to run if the resolved backup folder is inside this git repository, and `yakshamitraru-backup*` is also ignored in `.gitignore`.

## Recommended schedule & retention

- **Run `npm run backup-db` before every Prisma migration that changes or drops data.**
- Keep only the latest **one or two** backup copies and delete older folders promptly, since backups contain personal data (names, testimonial emails, and inquiry contact details if included).
- Keep backup folders private and never commit or share them publicly.

## Restoring from a backup

There is **no automated restore script yet**. To restore data, re-import records from the exported `.json` files (for example via a one-off Prisma script or `psql`/Supabase SQL editor), respecting foreign-key order:

1. `Event` first (ensure the referenced `createdById` user exists)
2. `EventArtist`, `Media`, and (if exported) `Inquiry` after `Event`
3. `Testimonial` independently
