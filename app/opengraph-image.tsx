import { ImageResponse } from "next/og";

export const alt = "Godot VFX Field Guide — Make it move. Make it sparkle.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px 90px",
          background:
            "radial-gradient(circle at 85% 12%, rgba(34, 211, 238, 0.22), transparent 42%), radial-gradient(circle at 80% 20%, rgba(232, 121, 249, 0.14), transparent 50%), #07080f",
          fontFamily: "Georgia, serif",
          color: "#eaecf5",
        }}
      >
        {/* Brand mark row */}
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background:
                "linear-gradient(135deg, #22d3ee 0%, #e879f9 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 24px rgba(34, 211, 238, 0.35)",
            }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#0a0612" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 L14.5 10 L21 12 L14.5 14 L12 21 L9.5 14 L3 12 L9.5 10 Z" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span
              style={{
                fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
                fontSize: 18,
                letterSpacing: "0.1em",
                color: "#eaecf5",
              }}
            >
              Godot VFX Field Guide
            </span>
            <span
              style={{
                fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
                fontSize: 13,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "#8b8fa6",
              }}
            >
              For Godot 4.6+ · GDScript
            </span>
          </div>
        </div>

        {/* Title block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 40 }}>
          <div
            style={{
              fontSize: 148,
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            <span style={{ color: "#eaecf5" }}>Make it&nbsp;</span>
            <span style={{ color: "#22d3ee", fontStyle: "italic" }}>move</span>
            <span style={{ color: "#eaecf5" }}>.</span>
          </div>
          <div
            style={{
              fontSize: 148,
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            <span style={{ color: "#eaecf5" }}>Make it&nbsp;</span>
            <span style={{ color: "#e879f9", fontStyle: "italic" }}>sparkle</span>
            <span style={{ color: "#eaecf5" }}>.</span>
          </div>
        </div>

        {/* Bottom row — title bars + tagline */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 40,
            marginTop: 40,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 80, height: 4, borderRadius: 2, background: "#22d3ee", display: "block" }} />
            <span style={{ width: 32, height: 4, borderRadius: 2, background: "#e879f9", display: "block" }} />
            <span style={{ width: 12, height: 4, borderRadius: 2, background: "#bef264", display: "block" }} />
          </div>
          <span
            style={{
              fontSize: 20,
              fontStyle: "italic",
              color: "#8b8fa6",
              textAlign: "right",
              maxWidth: 540,
            }}
          >
            Tweens, particles, shaders, post-processing — concept, demo, code, mental model.
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
