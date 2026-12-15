import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#C8FF00",
          color: "#0C0C0D",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 900,
          fontSize: 18,
          fontFamily: "monospace",
          border: "2px solid #0C0C0D",
        }}
      >
        C/
      </div>
    ),
    { ...size }
  );
}
