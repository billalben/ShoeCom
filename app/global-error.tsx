"use client";

// Replaces the root layout when it fails, so it can't rely on globals.css.
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
          textAlign: "center",
        }}
      >
        <title>Something went wrong | ShoeCom</title>
        <div role="alert">
          <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
          <p style={{ color: "#555" }}>
            ShoeCom hit an unexpected error. Please try again.
          </p>
          <button
            onClick={() => retry()}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: 0,
              background: "#2563eb",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
