"use client";

/*
 * Root layout failures can also remove its stylesheet and document shell;
 * brand-matched fallback colors keep this boundary readable without CSS.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#f8fafc",
          color: "#0f172a",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeContent: "center",
            padding: "1.5rem",
            textAlign: "center",
          }}
        >
          <h1>Something went wrong</h1>
          <p>Please try again to reload your workspace.</p>
          {error.digest ? <p>Reference: {error.digest}</p> : null}
          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: 44,
              padding: "0.75rem 1rem",
              border: 0,
              borderRadius: "var(--radius-ui, 6px)",
              background: "#4f46e5",
              color: "white",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
