import { decodeParam, loadGame } from "@/components/stats/ig/game";
import { igOgImage, ogSize } from "@/components/stats/ig/seo";
import { formatMoney } from "@/components/stats/ig/ui";

export const alt = "Instant Gaming price history";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ game: string }> }) {
  const data = await loadGame(decodeParam((await params).game)).catch(() => null);
  if (!data) return igOgImage("Price history", "Daily Instant Gaming prices and stock.");
  const { game } = data;
  const deal = game.discount > 0 ? ` · -${game.discount}% off ${formatMoney(game.retail)}` : "";
  return igOgImage(game.name, `${game.inStock ? formatMoney(game.price) : "Out of stock"}${game.inStock ? deal : ""} · ${game.type} price history`);
}
