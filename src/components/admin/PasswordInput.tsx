"use client";

import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import {
  forwardRef,
  type InputHTMLAttributes,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";

export type PasswordInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
>;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      className,
      autoCapitalize = "off",
      autoCorrect = "off",
      spellCheck = false,
      disabled,
      ...props
    },
    forwardedRef,
  ) {
    const [visible, setVisible] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
      const form = inputRef.current?.form;
      if (!form) return;

      function handleFormSubmit() {
        setVisible(false);
      }

      form.addEventListener("submit", handleFormSubmit);
      return () => {
        form.removeEventListener("submit", handleFormSubmit);
      };
    }, []);

    function setCombinedRef(node: HTMLInputElement | null) {
      inputRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    }

    function handleToggle(event: MouseEvent<HTMLButtonElement>) {
      const input = inputRef.current;
      const selectionStart = input?.selectionStart ?? null;
      const selectionEnd = input?.selectionEnd ?? null;
      const isPointerClick = event.detail > 0;

      setVisible((prev) => !prev);

      if (isPointerClick && input) {
        requestAnimationFrame(() => {
          input.focus({ preventScroll: true });
          if (selectionStart !== null && selectionEnd !== null) {
            try {
              input.setSelectionRange(selectionStart, selectionEnd);
            } catch {
              // Ignore if selection range cannot be applied
            }
          }
        });
      }
    }

    return (
      <div className="relative">
        <input
          ref={setCombinedRef}
          type={visible ? "text" : "password"}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          disabled={disabled}
          className={cn(
            "w-full rounded-md border border-input bg-background py-2.5 pl-3.5 pr-12 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-forest-deep focus:outline-none transition-colors [&::-ms-reveal]:hidden [&::-ms-clear]:hidden",
            className,
          )}
          {...props}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleToggle}
          className="absolute inset-y-0 right-0 flex min-h-10 w-11 items-center justify-center rounded-r-md text-ink-soft hover:text-forest-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-inset transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  },
);
