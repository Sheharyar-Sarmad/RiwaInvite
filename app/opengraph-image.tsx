
import { ImageResponse } from "next/og";

export const alt = "RiwaInvite: Beautiful digital invitations";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ORANGE = "#f97316";
const INK = "#1c1410";
const MUTED = "#78716c";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 88px",
          background:
            "linear-gradient(135deg, #fffaf5 0%, #fff1e3 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Soft warm glow */}
        <div
          style={{
            position: "absolute",
            top: -180,
            right: -120,
            width: 640,
            height: 640,
            borderRadius: 640,
            background:
              "radial-gradient(circle, rgba(249,115,22,0.22) 0%, rgba(249,115,22,0) 70%)",
          }}
        />

        {/* Left: brand and message */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 600,
            position: "relative",
          }}
        >
          {/* Brand */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: ORANGE,
                color: "#fff",
                fontSize: 30,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              R
            </div>

            <div
              style={{
                marginLeft: 16,
                fontSize: 32,
                fontWeight: 700,
                color: INK,
              }}
            >
              RiwaInvite
            </div>
          </div>

          {/* Headline */}
          <div
            style={{
              marginTop: 44,
              fontSize: 70,
              fontWeight: 700,
              lineHeight: 1.08,
              color: INK,
              letterSpacing: -1.5,
            }}
          >
            Invitations worth keeping.
          </div>

          {/* Description */}
          <div
            style={{
              marginTop: 24,
              fontSize: 28,
              lineHeight: 1.35,
              color: MUTED,
            }}
          >
            Create, share and track RSVPs, all in one place.
          </div>

          {/* Website */}
          <div
            style={{
              marginTop: 40,
              display: "flex",
              alignItems: "center",
              fontSize: 22,
              fontWeight: 700,
              color: ORANGE,
            }}
          >
            riwainvite.com
          </div>
        </div>

        {/* Right: abstract invitation design */}
        <div
          style={{
            width: 330,
            height: 430,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 36,
            borderRadius: 32,
            background: "#ffffff",
            border: "1px solid #fed7aa",
            boxShadow:
              "0 30px 60px -20px rgba(249,115,22,0.4)",
            transform: "rotate(4deg)",
            position: "relative",
          }}
        >
          {/* Decorative ornament */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              border: `2px solid ${ORANGE}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: ORANGE,
              fontSize: 32,
              fontWeight: 700,
            }}
          >
            ✦
          </div>

          {/* Decorative divider */}
          <div
            style={{
              width: 180,
              height: 3,
              borderRadius: 3,
              background: "#fed7aa",
              marginTop: 32,
            }}
          />

          {/* Abstract text lines */}
          <div
            style={{
              width: 220,
              height: 8,
              borderRadius: 4,
              background: "#f5e7dc",
              marginTop: 24,
            }}
          />

          <div
            style={{
              width: 180,
              height: 8,
              borderRadius: 4,
              background: "#f5e7dc",
              marginTop: 14,
            }}
          />

          <div
            style={{
              width: 140,
              height: 8,
              borderRadius: 4,
              background: "#f5e7dc",
              marginTop: 14,
            }}
          />

          {/* Decorative accent */}
          <div
            style={{
              width: 100,
              height: 3,
              borderRadius: 3,
              background: ORANGE,
              marginTop: 32,
            }}
          />

          {/* Bottom ornament */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginTop: 32,
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                background: ORANGE,
              }}
            />

            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                background: "#fed7aa",
              }}
            />

            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                background: ORANGE,
              }}
            />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
