import { mcOgImage, ogSize } from "@/components/stats/mc/seo";

export const alt = "Miraculixx Minecraft Stats";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return mcOgImage("Minecraft Stats", "Downloads over time and live usage metrics for every Miraculixx project.");
}
