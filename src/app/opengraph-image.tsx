import { ImageResponse } from "next/og";
import { contentService } from "@/modules/content/published";
import { seoService, shareImageAssets } from "@/modules/seo";

const FONT = "League Gothic";

export const alt = seoService.title();
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [font, colors] = await Promise.all([
  shareImageAssets.font(),
  shareImageAssets.colors("navy", "linen", "beige"),
]);

export default function Image() {
  const { name, role } = contentService.identity();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: colors.navy,
          fontFamily: FONT,
        }}
      >
        <div
          style={{
            display: "flex",
            color: colors.beige,
            fontSize: 208,
            lineHeight: 0.92,
            textTransform: "uppercase",
          }}
        >
          {name}
        </div>
        <div style={{ display: "flex", color: colors.linen, fontSize: 72 }}>
          {role}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: FONT, data: font, style: "normal", weight: 400 }] },
  );
}
