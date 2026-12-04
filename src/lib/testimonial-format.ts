export const TESTIMONIAL_TEXT_MIN_LENGTH = 30;
export const TESTIMONIAL_TEXT_MAX_LENGTH = 1500;
export const TESTIMONIAL_TEXT_MAX_RAW_LENGTH = 6000;

export interface FormattedRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type FormattedParagraph = FormattedRun[];

type ParagraphToken =
  | { kind: "text"; value: string }
  | { kind: "escaped"; value: string }
  | { kind: "stars"; count: number };

const WHITESPACE_RE = /\s/;
const KANNADA_RE = /[\u0C80-\u0CFF]/;

/**
 * Escapes plain text (such as public form submissions) so literal asterisks
 * and backslashes always display literally when rendered with the formatter.
 */
export function escapeTestimonialPlainText(plain: string): string {
  return plain
    .replace(/\r\n?/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/\*/g, "\\*");
}

function tokenizeParagraph(line: string): ParagraphToken[] {
  const tokens: ParagraphToken[] = [];
  let textBuf = "";

  const flushText = () => {
    if (textBuf.length > 0) {
      tokens.push({ kind: "text", value: textBuf });
      textBuf = "";
    }
  };

  let i = 0;
  while (i < line.length) {
    const ch = line[i];

    if (ch === "\\" && i + 1 < line.length) {
      const next = line[i + 1];
      if (next === "*" || next === "\\") {
        flushText();
        tokens.push({ kind: "escaped", value: next });
        i += 2;
        continue;
      }
    }

    if (ch === "*") {
      flushText();
      let count = 0;
      while (i < line.length && line[i] === "*") {
        count += 1;
        i += 1;
      }
      tokens.push({ kind: "stars", count });
      continue;
    }

    textBuf += ch;
    i += 1;
  }

  flushText();
  return tokens;
}

function getPrevChar(tokens: ParagraphToken[], index: number): string | null {
  if (index <= 0) return null;
  const prev = tokens[index - 1];
  if (prev.kind === "text" || prev.kind === "escaped") {
    return prev.value[prev.value.length - 1] ?? null;
  }
  return null;
}

function getNextChar(tokens: ParagraphToken[], index: number): string | null {
  if (index >= tokens.length - 1) return null;
  const next = tokens[index + 1];
  if (next.kind === "text" || next.kind === "escaped") {
    return next.value[0] ?? null;
  }
  return null;
}

function canCloseAt(tokens: ParagraphToken[], index: number): boolean {
  const prevChar = getPrevChar(tokens, index);
  return prevChar !== null && !WHITESPACE_RE.test(prevChar);
}

function canOpenAt(tokens: ParagraphToken[], index: number): boolean {
  const nextChar = getNextChar(tokens, index);
  return nextChar !== null && !WHITESPACE_RE.test(nextChar);
}

function hasClosingFor(
  tokens: ParagraphToken[],
  startIndex: number,
  needBold: boolean,
  needItalic: boolean,
): boolean {
  if (needBold && needItalic) {
    let totalClosable = 0;
    let hasAtLeastTwo = false;
    for (let j = startIndex + 1; j < tokens.length; j += 1) {
      const tok = tokens[j];
      if (tok.kind === "stars" && canCloseAt(tokens, j)) {
        totalClosable += tok.count;
        if (tok.count >= 2) hasAtLeastTwo = true;
        if (totalClosable >= 3 && hasAtLeastTwo) return true;
      }
    }
    return false;
  }

  const minCount = needBold ? 2 : 1;
  for (let j = startIndex + 1; j < tokens.length; j += 1) {
    const tok = tokens[j];
    if (tok.kind === "stars" && tok.count >= minCount && canCloseAt(tokens, j)) {
      return true;
    }
  }
  return false;
}

function mergeRuns(runs: FormattedRun[]): FormattedRun[] {
  const merged: FormattedRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const bold = Boolean(run.bold);
    const italic = Boolean(run.italic);
    const last = merged[merged.length - 1];
    if (last && Boolean(last.bold) === bold && Boolean(last.italic) === italic) {
      last.text += run.text;
    } else {
      const next: FormattedRun = { text: run.text };
      if (bold) next.bold = true;
      if (italic) next.italic = true;
      merged.push(next);
    }
  }
  return merged;
}

function parseParagraph(paragraphText: string): FormattedParagraph {
  if (!paragraphText) return [];

  const tokens = tokenizeParagraph(paragraphText);
  const runs: FormattedRun[] = [];
  let inBold = false;
  let inItalic = false;

  const pushText = (value: string) => {
    if (!value) return;
    const run: FormattedRun = { text: value };
    if (inBold) run.bold = true;
    if (inItalic) run.italic = true;
    runs.push(run);
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.kind === "text" || token.kind === "escaped") {
      pushText(token.value);
      continue;
    }

    let rem = token.count;
    const canClose = canCloseAt(tokens, i);
    const canOpen = canOpenAt(tokens, i);

    if (
      canOpen &&
      !inBold &&
      inItalic &&
      rem === 2 &&
      hasClosingFor(tokens, i, true, false)
    ) {
      inBold = true;
      rem = 0;
    } else if (canClose) {
      if (inBold && inItalic && rem >= 3) {
        inBold = false;
        inItalic = false;
        rem -= 3;
      } else {
        if (inBold && rem >= 2) {
          inBold = false;
          rem -= 2;
        }
        if (inItalic && rem >= 1) {
          inItalic = false;
          rem -= 1;
        }
      }
    }

    if (canOpen && rem > 0) {
      if (
        !inBold &&
        !inItalic &&
        rem >= 3 &&
        hasClosingFor(tokens, i, true, true)
      ) {
        inBold = true;
        inItalic = true;
        rem -= 3;
      } else {
        if (!inBold && rem >= 2 && hasClosingFor(tokens, i, true, false)) {
          inBold = true;
          rem -= 2;
        }
        if (!inItalic && rem >= 1 && hasClosingFor(tokens, i, false, true)) {
          inItalic = true;
          rem -= 1;
        }
      }
    }

    if (rem > 0) {
      pushText("*".repeat(rem));
    }
  }

  return mergeRuns(runs);
}

/**
 * Parses stored testimonial text into paragraphs of bold/italic runs.
 * Paragraphs are separated by blank lines (`\n\n`).
 */
export function parseTestimonialMarkup(raw: string): FormattedParagraph[] {
  const normalized = raw.replace(/\r\n?/g, "\n");
  if (!normalized) return [];

  const rawParagraphs = normalized.split(/\n{2,}/);
  const result: FormattedParagraph[] = [];

  for (const para of rawParagraphs) {
    const parsed = parseParagraph(para);
    if (parsed.length > 0) {
      result.push(parsed);
    }
  }

  return result;
}

function normalizeRunsForSerialization(runs: FormattedRun[]): FormattedRun[] {
  const initial = mergeRuns(runs);
  if (initial.length === 0) return [];

  // Move boundary whitespace out of marks so serialized delimiters always hug
  // non-whitespace characters and round-trip deterministically.
  const expanded: FormattedRun[] = [];
  for (let i = 0; i < initial.length; i += 1) {
    const run = initial[i];
    const bold = Boolean(run.bold);
    const italic = Boolean(run.italic);

    if (!bold && !italic) {
      expanded.push(run);
      continue;
    }

    const prev = initial[i - 1];
    const next = initial[i + 1];

    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(run.text);
    if (!match) {
      expanded.push(run);
      continue;
    }

    const [, leading, core, trailing] = match;

    if (!core) {
      // Pure whitespace run: keep only the mark intersection of its neighbours
      // (so spaces inside a bold phrase stay bold, while isolated spaces drop marks).
      const sharedBold = Boolean(prev?.bold) && Boolean(next?.bold);
      const sharedItalic = Boolean(prev?.italic) && Boolean(next?.italic);
      expanded.push({
        text: run.text,
        ...(sharedBold ? { bold: true } : {}),
        ...(sharedItalic ? { italic: true } : {}),
      });
      continue;
    }

    if (leading) {
      const sharedBold = bold && Boolean(prev?.bold);
      const sharedItalic = italic && Boolean(prev?.italic);
      expanded.push({
        text: leading,
        ...(sharedBold ? { bold: true } : {}),
        ...(sharedItalic ? { italic: true } : {}),
      });
    }

    expanded.push({
      text: core,
      ...(bold ? { bold: true } : {}),
      ...(italic ? { italic: true } : {}),
    });

    if (trailing) {
      const sharedBold = bold && Boolean(next?.bold);
      const sharedItalic = italic && Boolean(next?.italic);
      expanded.push({
        text: trailing,
        ...(sharedBold ? { bold: true } : {}),
        ...(sharedItalic ? { italic: true } : {}),
      });
    }
  }

  return mergeRuns(expanded);
}

function serializeParagraph(runs: FormattedParagraph): string {
  const normalized = normalizeRunsForSerialization(runs);
  if (normalized.length === 0) return "";

  let out = "";
  let curBold = false;
  let curItalic = false;

  for (const run of normalized) {
    const nextBold = Boolean(run.bold);
    const nextItalic = Boolean(run.italic);

    const closeBold = curBold && !nextBold;
    const closeItalic = curItalic && !nextItalic;
    if (closeBold && closeItalic) {
      out += "***";
    } else if (closeBold) {
      out += "**";
    } else if (closeItalic) {
      out += "*";
    }

    const openBold = !curBold && nextBold;
    const openItalic = !curItalic && nextItalic;
    if (openBold && openItalic) {
      out += "***";
    } else if (openBold) {
      out += "**";
    } else if (openItalic) {
      out += "*";
    }

    curBold = nextBold;
    curItalic = nextItalic;
    out += escapeTestimonialPlainText(run.text);
  }

  if (curBold && curItalic) {
    out += "***";
  } else if (curBold) {
    out += "**";
  } else if (curItalic) {
    out += "*";
  }

  return out;
}

/**
 * Serializes paragraphs of bold/italic runs into plain text with `**bold**`
 * and `*italic*` markers, escaped literal asterisks (`\*`), and blank lines
 * between paragraphs.
 */
export function serializeTestimonialParagraphs(
  paragraphs: FormattedParagraph[],
): string {
  const serialized = paragraphs
    .map((para) => serializeParagraph(para))
    .filter((para) => para.trim().length > 0);

  return serialized.join("\n\n");
}

/**
 * Extracts the visible plain text of a stored testimonial (without formatting
 * markers and with escaped asterisks/backslashes unescaped).
 */
export function getTestimonialVisibleText(raw: string): string {
  const paragraphs = parseTestimonialMarkup(raw);
  return paragraphs
    .map((runs) => runs.map((run) => run.text).join(""))
    .join("\n\n");
}

/**
 * Counts the trimmed visible character length, excluding formatting markers.
 */
export function getTestimonialVisibleLength(raw: string): number {
  return getTestimonialVisibleText(raw).trim().length;
}

/**
 * Detects language using the same Kannada script heuristic as the public form.
 */
export function detectTestimonialLanguage(raw: string): "kn" | "en" {
  return KANNADA_RE.test(getTestimonialVisibleText(raw)) ? "kn" : "en";
}
