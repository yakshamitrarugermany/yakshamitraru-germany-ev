import {
  parseTestimonialMarkup,
  type FormattedRun,
} from "@/lib/testimonial-format";
import { Fragment, type ReactNode } from "react";

function renderRun(run: FormattedRun, key: string): ReactNode {
  if (run.bold && run.italic) {
    return (
      <strong key={key} className="font-bold">
        <em className="italic">{run.text}</em>
      </strong>
    );
  }
  if (run.bold) {
    return (
      <strong key={key} className="font-bold">
        {run.text}
      </strong>
    );
  }
  if (run.italic) {
    return (
      <em key={key} className="italic">
        {run.text}
      </em>
    );
  }
  return <Fragment key={key}>{run.text}</Fragment>;
}

interface FormattedTestimonialTextProps {
  text: string;
  mode?: "paragraphs" | "inline";
  paragraphClassName?: string;
}

export function FormattedTestimonialText({
  text,
  mode = "paragraphs",
  paragraphClassName,
}: FormattedTestimonialTextProps) {
  const paragraphs = parseTestimonialMarkup(text);
  if (paragraphs.length === 0) return null;

  if (mode === "inline") {
    return (
      <>
        {paragraphs.map((runs, pIdx) => (
          <Fragment key={pIdx}>
            {pIdx > 0 ? " " : null}
            {runs.map((run, rIdx) => renderRun(run, `${pIdx}-${rIdx}`))}
          </Fragment>
        ))}
      </>
    );
  }

  return (
    <>
      {paragraphs.map((runs, pIdx) => (
        <p key={pIdx} className={paragraphClassName}>
          {runs.map((run, rIdx) => renderRun(run, `${pIdx}-${rIdx}`))}
        </p>
      ))}
    </>
  );
}
