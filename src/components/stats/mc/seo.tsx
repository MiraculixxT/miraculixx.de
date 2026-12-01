import type { Metadata } from "next";
import { ImageResponse } from "next/og";

export const MC_SITE_NAME = "Miraculixx Minecraft Stats";
export const ogSize = { width: 1200, height: 630 };

export function mcMetadata({ title, description, path }: { title?: string; description: string; path: string }): Metadata {
  const fullTitle = title ? `${title} · ${MC_SITE_NAME}` : MC_SITE_NAME;
  return {
    metadataBase: new URL("https://miraculixx.de"),
    title: { absolute: fullTitle },
    description,
    applicationName: MC_SITE_NAME,
    keywords: ["Minecraft", "Modrinth", "mod statistics", "downloads", "VeinMiner", "Minecraft versions"],
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: MC_SITE_NAME, title: fullTitle, description, url: path, locale: "en_GB" },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}

export function mcOgImage(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#16181c", color: "#ecf9fb" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 88, height: 88, borderRadius: 24, background: "#1bd96a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 52, fontWeight: 700, color: "#16181c" }}>M</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 40, fontWeight: 700 }}>Minecraft Stats</span>
            <span style={{ fontSize: 22, letterSpacing: 4, color: "#96a2b0" }}>MODRINTH + LIVE METRICS</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span style={{ fontSize: 84, fontWeight: 700, lineHeight: 1 }}>{title}</span>
          <span style={{ fontSize: 34, color: "#b0bac5", lineHeight: 1.3 }}>{subtitle}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, color: "#96a2b0" }}>
          <span>miraculixx.de/stats/mc</span>
          <span style={{ height: 8, width: 240, borderRadius: 8, background: "#1bd96a" }} />
        </div>
      </div>
    ),
    ogSize,
  );
}
