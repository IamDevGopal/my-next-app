import { ImageResponse } from "next/og";

export const alt = "TaskFlow — Less scattered work. More shared progress.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 64, background: "#f4faf7", color: "#172b3a", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 62, height: 62, borderRadius: 16, background: "#047857", color: "white", fontSize: 24, fontWeight: 700 }}>TF</div>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>TaskFlow.</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.12 }}>
        <div style={{ display: "flex" }}>Less scattered work.</div>
        <div style={{ display: "flex", color: "#047857" }}>More shared progress.</div>
      </div>
      <div style={{ display: "flex", maxWidth: 900, fontSize: 25, lineHeight: 1.5, color: "#607080" }}>A clearer home for your people, tasks and conversations.</div>
      <div style={{ display: "flex", borderTop: "1px solid #dce7e2", paddingTop: 24, fontSize: 18, color: "#047857" }}>Teams · Tasks · Context · Conversations</div>
    </div>,
    size,
  );
}
