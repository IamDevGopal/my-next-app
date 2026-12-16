import { ImageResponse } from "next/og";

export const alt = "Cohespace — Less scattered work. More shared progress.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 64,
        background: "#f8fafc",
        color: "#0f172a",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 62,
            height: 62,
            borderRadius: 6,
            background: "#4f46e5",
            color: "white",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          C
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: -1,
          }}
        >
          Cohespace.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 4,
          fontSize: 76,
          fontWeight: 700,
          letterSpacing: -3,
          lineHeight: 1.12,
        }}
      >
        <div style={{ display: "flex" }}>Less scattered work.</div>
        <div style={{ display: "flex", color: "#4f46e5" }}>
          More shared progress.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          maxWidth: 900,
          fontSize: 25,
          lineHeight: 1.5,
          color: "#64748b",
        }}
      >
        Personal focus. Company collaboration. Clear workspace access.
      </div>
      <div
        style={{
          display: "flex",
          borderTop: "1px solid #e2e8f0",
          paddingTop: 24,
          fontSize: 18,
          color: "#4f46e5",
        }}
      >
        Teams · Tasks · Context · Conversations
      </div>
    </div>,
    size,
  );
}
