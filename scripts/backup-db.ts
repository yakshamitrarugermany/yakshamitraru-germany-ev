import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/lib/prisma";

const UTF8_BOM = "\uFEFF";

const EVENT_COLUMNS = [
  "id",
  "title",
  "yakshaganaTitle",
  "organisedBy",
  "slug",
  "description",
  "eventType",
  "startDate",
  "venueName",
  "address",
  "city",
  "country",
  "bookingRequired",
  "reservationUrl",
  "timeText",
  "status",
  "coverImageUrl",
  "coverImagePublicId",
  "createdById",
  "createdAt",
  "updatedAt",
] as const;

const ARTIST_COLUMNS = [
  "id",
  "name",
  "slug",
  "photoUrl",
  "photoPublicId",
  "photoAlt",
  "mainRole",
  "shortDescription",
  "bio",
  "featured",
  "sortOrder",
  "createdAt",
  "updatedAt",
] as const;

const EVENT_ARTIST_COLUMNS = [
  "id",
  "eventId",
  "artistId",
  "name",
  "role",
  "rolePhotoUrl",
  "rolePhotoPublicId",
  "rolePhotoAlt",
  "sortOrder",
] as const;

const MEDIA_COLUMNS = [
  "id",
  "type",
  "title",
  "description",
  "cloudinaryUrl",
  "cloudinaryPublicId",
  "embedUrl",
  "embedProvider",
  "eventId",
  "uploadedById",
  "featured",
  "sortOrder",
  "createdAt",
] as const;

const TESTIMONIAL_COLUMNS = [
  "id",
  "name",
  "email",
  "affiliation",
  "role",
  "event",
  "city",
  "country",
  "language",
  "text",
  "consentGiven",
  "status",
  "source",
  "sortOrder",
  "createdAt",
] as const;

const MILESTONE_COLUMNS = [
  "id",
  "dateLabel",
  "title",
  "description",
  "status",
  "sortOrder",
  "createdAt",
  "updatedAt",
] as const;

const INQUIRY_COLUMNS = [
  "id",
  "type",
  "name",
  "email",
  "phone",
  "organization",
  "city",
  "requestedEventType",
  "preferredDate",
  "expectedAudience",
  "message",
  "eventId",
  "status",
  "consentGiven",
  "createdAt",
] as const;

interface ExportSummaryItem {
  table: string;
  count: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatFolderTimestamp(now: Date, includeSeconds = false): string {
  const datePart = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const timePart = `${pad2(now.getHours())}${pad2(now.getMinutes())}`;
  return includeSeconds
    ? `${datePart}-${timePart}-${pad2(now.getSeconds())}`
    : `${datePart}-${timePart}`;
}

function expandHomeDir(inputPath: string): string {
  if (inputPath === "~") return os.homedir();
  if (inputPath.startsWith("~/") || inputPath.startsWith("~\\")) {
    return path.join(os.homedir(), inputPath.slice(2));
  }
  return inputPath;
}

function resolveRealPathOrNearestAncestor(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  const tailSegments: string[] = [];
  let current = resolved;

  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) {
      return resolved;
    }
    tailSegments.unshift(path.basename(current));
    current = parent;
  }

  const realAncestor = fs.realpathSync(current);
  return tailSegments.length > 0
    ? path.join(realAncestor, ...tailSegments)
    : realAncestor;
}

function normalizeForComparison(filePath: string): string {
  const normalized = path.resolve(filePath);
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

function isInsideOrEqualDirectory(candidatePath: string, rootPath: string): boolean {
  const normCandidate = normalizeForComparison(candidatePath);
  const normRoot = normalizeForComparison(rootPath);
  const relative = path.relative(normRoot, normCandidate);
  return (
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative))
  );
}

function resolveBackupBaseDir(): string {
  const configured = process.env.BACKUP_DIR?.trim();
  if (configured) {
    return path.resolve(expandHomeDir(configured));
  }
  return path.resolve(os.homedir(), "yakshamitraru-backups");
}

function assertOutsideRepository(targetPath: string): void {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(scriptDir, "..");
  const candidateReal = resolveRealPathOrNearestAncestor(targetPath);
  const repoRootReal = resolveRealPathOrNearestAncestor(repoRoot);
  const cwdReal = resolveRealPathOrNearestAncestor(process.cwd());

  if (
    isInsideOrEqualDirectory(candidateReal, repoRootReal) ||
    isInsideOrEqualDirectory(candidateReal, cwdReal)
  ) {
    throw new Error(
      `Refusing to write backup inside the project repository (${candidateReal}). Set BACKUP_DIR to a folder outside the repository or unset BACKUP_DIR to use the default home directory.`,
    );
  }
}

function serializeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";

  let raw: string;
  if (value instanceof Date) {
    raw = value.toISOString();
  } else if (typeof value === "object") {
    raw = JSON.stringify(value);
  } else {
    raw = String(value);
  }

  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function toCsv(
  rows: ReadonlyArray<Record<string, unknown>>,
  fallbackColumns: readonly string[],
): string {
  const columns =
    rows.length > 0
      ? Array.from(new Set([...fallbackColumns, ...Object.keys(rows[0])]))
      : [...fallbackColumns];

  const lines: string[] = [columns.map(serializeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(columns.map((col) => serializeCsvCell(row[col])).join(","));
  }
  return `${UTF8_BOM}${lines.join("\r\n")}\r\n`;
}

function writeTableFiles(
  backupDir: string,
  tableName: string,
  rows: ReadonlyArray<Record<string, unknown>>,
  fallbackColumns: readonly string[],
): void {
  const jsonPath = path.join(backupDir, `${tableName}.json`);
  const csvPath = path.join(backupDir, `${tableName}.csv`);

  fs.writeFileSync(jsonPath, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
  fs.writeFileSync(csvPath, toCsv(rows, fallbackColumns), "utf8");
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "[REDACTED_URL]")
    .replace(/(password|pwd|secret|token)=[^\s&;"'`]+/gi, "$1=[REDACTED]")
    .replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, "[REDACTED_EMAIL]");
}

async function tableExistsInDatabase(tableName: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
    ) AS "exists"
  `;
  return Boolean(rows[0]?.exists);
}

async function columnExistsInDatabase(
  tableName: string,
  columnName: string,
): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
        AND column_name = ${columnName}
    ) AS "exists"
  `;
  return Boolean(rows[0]?.exists);
}

function buildReadmeText(options: {
  createdAt: Date;
  summaries: ExportSummaryItem[];
  includedInquiries: boolean;
  skippedEventArtist: boolean;
}): string {
  const { createdAt, summaries, includedInquiries, skippedEventArtist } =
    options;

  const lines = [
    "Yakshamitraru Germany e.V. — Local Database Backup",
    "==================================================",
    "",
    `Created (UTC):   ${createdAt.toISOString()}`,
    `Created (local): ${createdAt.toLocaleString("en-GB")}`,
    "",
    "What this folder contains",
    "-------------------------",
    "A point-in-time export (JSON and UTF-8 BOM CSV) of application content tables",
    "from the Yakshamitraru Germany database.",
    "",
    "Exported tables:",
    ...summaries.map((item) => `- ${item.table}: ${item.count} row(s)`),
    ...(skippedEventArtist
      ? ["- EventArtist: skipped (table does not exist in database)"]
      : []),
    ...(!includedInquiries
      ? [
          "- Inquiry: not exported (run with --include-inquiries to include inquiries)",
        ]
      : []),
    "",
    "Authentication tables (user, session, account, verification) are NEVER exported.",
    "",
    "PRIVACY & RETENTION NOTICE",
    "--------------------------",
    includedInquiries
      ? "This backup contains personal data, including names, testimonial details, and visitor inquiry contact details (such as email addresses and phone numbers)."
      : "This backup contains personal data (such as reviewer and artist names, and optional reviewer email addresses on testimonials).",
    "- Keep this folder private and encrypted/restricted to authorised maintainers.",
    "- Never commit this folder to git or upload it to a public location.",
    "- Delete this backup when it is no longer needed (keep only the latest 1–2 copies).",
    "",
  ];

  return lines.join("\n");
}

function parseCliFlags(argv: string[]): { includeInquiries: boolean } {
  let includeInquiries = false;

  for (const arg of argv) {
    if (arg === "--include-inquiries") {
      includeInquiries = true;
    } else if (arg === "--") {
      continue;
    } else {
      throw new Error(
        `Unknown option "${arg}". Supported options: --include-inquiries`,
      );
    }
  }

  return { includeInquiries };
}

async function main() {
  const { includeInquiries } = parseCliFlags(process.argv.slice(2));

  const baseDir = resolveBackupBaseDir();
  assertOutsideRepository(baseDir);

  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error(
      "DATABASE_URL is not set. Configure your local .env before running backup-db.",
    );
  }

  const now = new Date();
  let backupDir = path.join(
    baseDir,
    `yakshamitraru-backup-${formatFolderTimestamp(now, false)}`,
  );
  if (fs.existsSync(backupDir)) {
    backupDir = path.join(
      baseDir,
      `yakshamitraru-backup-${formatFolderTimestamp(now, true)}`,
    );
  }
  assertOutsideRepository(backupDir);

  // Query all selected tables first so we do not leave an incomplete folder on DB errors.
  const events = await prisma.event.findMany({
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
  });

  let artists: Array<Record<string, unknown>> | null = null;
  if (
    "artist" in prisma &&
    typeof prisma.artist?.findMany === "function" &&
    (await tableExistsInDatabase("Artist"))
  ) {
    artists = await prisma.artist.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
  }

  let eventArtists: Array<Record<string, unknown>> | null = null;
  let eventArtistColumns: readonly string[] = EVENT_ARTIST_COLUMNS;
  if (
    "eventArtist" in prisma &&
    typeof prisma.eventArtist?.findMany === "function" &&
    (await tableExistsInDatabase("EventArtist"))
  ) {
    const hasArtistLinkColumns = await columnExistsInDatabase(
      "EventArtist",
      "artistId",
    );
    eventArtistColumns = hasArtistLinkColumns
      ? EVENT_ARTIST_COLUMNS
      : EVENT_ARTIST_COLUMNS.filter(
          (col) =>
            col !== "artistId" &&
            col !== "rolePhotoUrl" &&
            col !== "rolePhotoPublicId" &&
            col !== "rolePhotoAlt",
        );

    eventArtists = await prisma.eventArtist.findMany({
      orderBy: [{ eventId: "asc" }, { sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        eventId: true,
        ...(hasArtistLinkColumns
          ? {
              artistId: true,
              rolePhotoUrl: true,
              rolePhotoPublicId: true,
              rolePhotoAlt: true,
            }
          : {}),
        name: true,
        role: true,
        sortOrder: true,
      },
    });
  }

  const media = await prisma.media.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });

  const hasTestimonialSource = await columnExistsInDatabase(
    "Testimonial",
    "source",
  );
  const testimonialColumns = hasTestimonialSource
    ? TESTIMONIAL_COLUMNS
    : TESTIMONIAL_COLUMNS.filter((col) => col !== "source");

  const testimonials = await prisma.testimonial.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      affiliation: true,
      role: true,
      event: true,
      city: true,
      country: true,
      language: true,
      text: true,
      consentGiven: true,
      status: true,
      ...(hasTestimonialSource ? { source: true } : {}),
      sortOrder: true,
      createdAt: true,
    },
  });

  let milestones: Array<Record<string, unknown>> | null = null;
  if (
    "milestone" in prisma &&
    typeof prisma.milestone?.findMany === "function" &&
    (await tableExistsInDatabase("Milestone"))
  ) {
    milestones = await prisma.milestone.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
  }

  const inquiries = includeInquiries
    ? await prisma.inquiry.findMany({
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
    : null;

  fs.mkdirSync(backupDir, { recursive: true });

  const summaries: ExportSummaryItem[] = [];

  writeTableFiles(backupDir, "Event", events, EVENT_COLUMNS);
  summaries.push({ table: "Event", count: events.length });

  if (artists !== null) {
    writeTableFiles(backupDir, "Artist", artists, ARTIST_COLUMNS);
    summaries.push({ table: "Artist", count: artists.length });
  }

  if (eventArtists !== null) {
    writeTableFiles(backupDir, "EventArtist", eventArtists, eventArtistColumns);
    summaries.push({ table: "EventArtist", count: eventArtists.length });
  }

  writeTableFiles(backupDir, "Media", media, MEDIA_COLUMNS);
  summaries.push({ table: "Media", count: media.length });

  writeTableFiles(backupDir, "Testimonial", testimonials, testimonialColumns);
  summaries.push({ table: "Testimonial", count: testimonials.length });

  if (milestones !== null) {
    writeTableFiles(backupDir, "Milestone", milestones, MILESTONE_COLUMNS);
    summaries.push({ table: "Milestone", count: milestones.length });
  }

  if (inquiries !== null) {
    writeTableFiles(backupDir, "Inquiry", inquiries, INQUIRY_COLUMNS);
    summaries.push({ table: "Inquiry", count: inquiries.length });
  }

  fs.writeFileSync(
    path.join(backupDir, "README.txt"),
    buildReadmeText({
      createdAt: now,
      summaries,
      includedInquiries: includeInquiries,
      skippedEventArtist: eventArtists === null,
    }),
    "utf8",
  );

  console.log(`Backup written to: ${backupDir}`);
  for (const item of summaries) {
    console.log(`  ${item.table}: ${item.count} row(s)`);
  }
  if (eventArtists === null) {
    console.log("  EventArtist: skipped (table not present)");
  }
  if (!includeInquiries) {
    console.log("  Inquiry: omitted (pass --include-inquiries to export)");
  }
}

main()
  .catch((err) => {
    console.error("Database backup failed:", sanitizeErrorMessage(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
