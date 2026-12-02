"use client";

import { useEffect, useRef } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error("[global-error]", { digest: error.digest ?? null });
  }, [error.digest]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Something went wrong — Yakshamitraru Germany e.V.</title>
        <style>{`
          * { box-sizing: border-box; }
          html, body {
            margin: 0;
            padding: 0;
            min-height: 100%;
            background-color: #f6f2e8;
            color: #1f2b27;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            -webkit-font-smoothing: antialiased;
          }
          .ge-main {
            min-height: 100dvh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2rem 1rem;
          }
          .ge-card {
            width: 100%;
            max-width: 32rem;
            background-color: rgba(255, 255, 255, 0.72);
            border: 1px solid #dfd7c6;
            border-radius: 1rem;
            padding: 3rem 1.5rem;
            text-align: center;
          }
          .ge-rule {
            display: inline-block;
            width: 2.5rem;
            height: 1px;
            background-color: #d9a74a;
            margin-bottom: 1.5rem;
          }
          .ge-heading {
            margin: 0;
            font-family: Georgia, "Times New Roman", ui-serif, serif;
            font-weight: 400;
            font-size: clamp(2.25rem, 5vw, 3.25rem);
            line-height: 1.08;
            letter-spacing: -0.025em;
            color: #1b3a30;
            outline: none;
          }
          .ge-heading:focus-visible {
            outline: 2px solid #d9a74a;
            outline-offset: 4px;
            border-radius: 4px;
          }
          .ge-text {
            margin: 1rem 0 0;
            font-size: 1.0625rem;
            line-height: 1.6;
            color: #55625d;
          }
          .ge-actions {
            margin-top: 2rem;
            display: flex;
            flex-direction: column;
            align-items: stretch;
            justify-content: center;
            gap: 0.75rem;
          }
          .ge-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 2.5rem;
            padding: 0 2rem;
            border-radius: 0.375rem;
            font-family: inherit;
            font-size: 0.875rem;
            font-weight: 500;
            line-height: 1;
            text-decoration: none;
            cursor: pointer;
            transition: background-color 150ms ease;
          }
          .ge-btn:focus-visible {
            outline: 2px solid #1f2b27;
            outline-offset: 2px;
          }
          .ge-btn-primary {
            border: none;
            background-color: #d9a74a;
            color: #1b3a30;
          }
          .ge-btn-primary:hover {
            background-color: #cca047;
          }
          .ge-btn-secondary {
            border: 1.5px solid #9e7528;
            background-color: transparent;
            color: #1f2b27;
          }
          .ge-btn-secondary:hover {
            background-color: rgba(217, 167, 74, 0.18);
          }
          @media (min-width: 640px) {
            .ge-card {
              padding: 3.5rem 2.5rem;
            }
            .ge-actions {
              flex-direction: row;
              align-items: center;
            }
          }
        `}</style>
      </head>
      <body>
        <main className="ge-main">
          <div className="ge-card">
            <span className="ge-rule" aria-hidden="true" />
            <h1 ref={headingRef} tabIndex={-1} className="ge-heading">
              Something went wrong
            </h1>
            <p className="ge-text">Please try again.</p>
            <div className="ge-actions">
              <button
                type="button"
                className="ge-btn ge-btn-primary"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className="ge-btn ge-btn-secondary">
                Go home
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
