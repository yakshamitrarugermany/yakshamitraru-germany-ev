"use client";

import {
  getTestimonialVisibleLength,
  parseTestimonialMarkup,
  serializeTestimonialParagraphs,
  TESTIMONIAL_TEXT_MAX_LENGTH,
  TESTIMONIAL_TEXT_MIN_LENGTH,
  type FormattedParagraph,
  type FormattedRun,
} from "@/lib/testimonial-format";
import { cn } from "@/lib/utils";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import Italic from "@tiptap/extension-italic";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type JSONContent,
} from "@tiptap/react";
import { Bold as BoldIcon, Italic as ItalicIcon } from "lucide-react";
import { useEffect, useMemo } from "react";

// Disable markdown-style * / ** input & paste rules so literal asterisks stay literal.
const TestimonialBold = Bold.extend({
  addInputRules() {
    return [];
  },
  addPasteRules() {
    return [];
  },
});

const TestimonialItalic = Italic.extend({
  addInputRules() {
    return [];
  },
  addPasteRules() {
    return [];
  },
});

function markupToTiptapDoc(markup: string): JSONContent {
  const paragraphs = parseTestimonialMarkup(markup);
  if (paragraphs.length === 0) {
    return {
      type: "doc",
      content: [{ type: "paragraph" }],
    };
  }

  return {
    type: "doc",
    content: paragraphs.map((runs) => ({
      type: "paragraph",
      content: runs.map((run) => {
        const marks: Array<{ type: "bold" | "italic" }> = [];
        if (run.bold) marks.push({ type: "bold" });
        if (run.italic) marks.push({ type: "italic" });
        return {
          type: "text",
          text: run.text,
          ...(marks.length > 0 ? { marks } : {}),
        };
      }),
    })),
  };
}

function tiptapDocToMarkup(doc: JSONContent): string {
  const paragraphs: FormattedParagraph[] = [];

  for (const node of doc.content ?? []) {
    if (node.type !== "paragraph") continue;
    const runs: FormattedRun[] = [];

    for (const child of node.content ?? []) {
      if (child.type !== "text" || !child.text) continue;
      const markTypes = new Set((child.marks ?? []).map((mark) => mark.type));
      const run: FormattedRun = { text: child.text };
      if (markTypes.has("bold")) run.bold = true;
      if (markTypes.has("italic")) run.italic = true;
      runs.push(run);
    }

    if (runs.length > 0) {
      paragraphs.push(runs);
    }
  }

  return serializeTestimonialParagraphs(paragraphs);
}

interface AdminTestimonialTextEditorProps {
  id: string;
  labelId?: string;
  value: string;
  onChange: (nextValue: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  placeholder?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  lang?: string;
  minHeightClass?: string;
}

export function AdminTestimonialTextEditor({
  id,
  labelId,
  value,
  onChange,
  onBlur,
  disabled = false,
  placeholder = "Enter the testimonial text…",
  ariaInvalid,
  ariaDescribedBy,
  lang,
  minHeightClass = "min-h-[140px]",
}: AdminTestimonialTextEditorProps) {
  const initialContent = useMemo(
    () => markupToTiptapDoc(value),
    // Initial document only — subsequent edits flow from the editor outward.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const visibleLength = getTestimonialVisibleLength(value);
  const isKannada = lang === "kn" || /[\u0C80-\u0CFF]/.test(value);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      Document,
      Paragraph,
      Text,
      TestimonialBold,
      TestimonialItalic,
      UndoRedo,
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        ...(labelId ? { "aria-labelledby": labelId } : {}),
        ...(ariaInvalid ? { "aria-invalid": "true" } : {}),
        ...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {}),
        ...(lang ? { lang } : {}),
        class: cn(
          "w-full px-3.5 py-2.5 text-sm leading-relaxed text-foreground",
          minHeightClass,
        ),
      },
    },
    onUpdate({ editor: currentEditor }) {
      const nextMarkup = tiptapDocToMarkup(currentEditor.getJSON());
      onChange(nextMarkup);
    },
    onBlur() {
      onBlur?.();
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view?.dom;
    if (!dom) return;

    if (ariaInvalid) {
      dom.setAttribute("aria-invalid", "true");
    } else {
      dom.removeAttribute("aria-invalid");
    }

    if (ariaDescribedBy) {
      dom.setAttribute("aria-describedby", ariaDescribedBy);
    } else {
      dom.removeAttribute("aria-describedby");
    }

    if (lang) {
      dom.setAttribute("lang", lang);
    } else {
      dom.removeAttribute("lang");
    }
  }, [editor, ariaInvalid, ariaDescribedBy, lang]);

  const activeMarks = useEditorState({
    editor,
    selector: (ctx) => ({
      bold: ctx.editor ? ctx.editor.isActive("bold") : false,
      italic: ctx.editor ? ctx.editor.isActive("italic") : false,
    }),
  });

  const isBoldActive = activeMarks?.bold ?? false;
  const isItalicActive = activeMarks?.italic ?? false;

  return (
    <div
      className={cn(
        "testimonial-editor rounded-md border bg-background transition-colors focus-within:border-forest-deep",
        ariaInvalid ? "border-crimson/70" : "border-input",
        disabled && "opacity-60",
      )}
    >
      <div
        role="toolbar"
        aria-label="Text formatting"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/35 px-2.5 py-1.5"
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled || !editor}
            aria-label="Bold"
            aria-pressed={isBoldActive}
            title="Bold (Ctrl+B / ⌘B)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded border text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
              isBoldActive
                ? "border-forest-deep bg-forest-deep text-cream"
                : "border-transparent text-foreground hover:border-border hover:bg-background",
            )}
          >
            <BoldIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={disabled || !editor}
            aria-label="Italic"
            aria-pressed={isItalicActive}
            title="Italic (Ctrl+I / ⌘I)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded border text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
              isItalicActive
                ? "border-forest-deep bg-forest-deep text-cream"
                : "border-transparent text-foreground hover:border-border hover:bg-background",
            )}
          >
            <ItalicIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <span
          className={cn(
            "font-mono text-xs tabular-nums",
            visibleLength > TESTIMONIAL_TEXT_MAX_LENGTH
              ? "text-crimson"
              : visibleLength >= TESTIMONIAL_TEXT_MIN_LENGTH
                ? "text-forest"
                : "text-ink-soft",
          )}
        >
          {visibleLength} / {TESTIMONIAL_TEXT_MAX_LENGTH}{" "}
          <span className="font-sans text-[11px]">
            (min {TESTIMONIAL_TEXT_MIN_LENGTH})
          </span>
        </span>
      </div>

      <div
        style={
          isKannada
            ? {
                fontFamily:
                  'var(--font-manrope), "Noto Sans Kannada", "Tunga", "Nirmala UI", sans-serif',
              }
            : undefined
        }
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
