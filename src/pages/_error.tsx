/**
 * Historical Pages fallback retained alongside App Router boundaries.
 * Its build necessity has not been reproduced in the current static-check
 * scope; removal requires a separately authorized build investigation.
 */
export default function Error({ statusCode }: { statusCode?: number }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        textAlign: "center",
        background: "var(--background, #f8fafc)",
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div>
        <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "#be123c" }}>
          {statusCode ?? "Error"}
        </p>
        <h1
          style={{
            marginTop: "0.5rem",
            fontSize: "1.875rem",
            color: "var(--foreground, #0f172a)",
          }}
        >
          {statusCode === 404 ? "Page not found" : "Something went wrong"}
        </h1>
        <a
          href="/login"
          style={{
            marginTop: "1.5rem",
            display: "inline-block",
            padding: "0.5rem 1rem",
            background: "var(--primary, #4f46e5)",
            color: "white",
            borderRadius: "var(--radius-ui, 6px)",
            textDecoration: "none",
            fontSize: "0.875rem",
            fontWeight: 600,
          }}
        >
          Back to Cohespace
        </a>
      </div>
    </main>
  );
}

Error.getInitialProps = ({
  res,
  err,
}: {
  res?: { statusCode?: number };
  err?: { statusCode?: number };
}) => {
  const statusCode = res?.statusCode ?? err?.statusCode ?? 404;
  return { statusCode };
};
