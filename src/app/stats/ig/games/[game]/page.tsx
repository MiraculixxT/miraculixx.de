import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import JsonLd from "@/components/site/JsonLd";
import { GameDetails } from "@/components/stats/ig/GamePanel";
import { decodeParam, loadGame, priceStats } from "@/components/stats/ig/game";
import { igMetadata } from "@/components/stats/ig/seo";
import { Panel, coverUrl, formatDate, formatMoney, gameHref, productLink } from "@/components/stats/ig/ui";
import { SITE_URL } from "@/app/config";

export const revalidate = 3600;
export const generateStaticParams = async () => [];

type Props = { params: Promise<{ game: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await loadGame(decodeParam((await params).game));
  if (!data) return { title: "Game not found", robots: { index: false } };
  const { game, history } = data;
  const stats = priceStats(history);
  const price = game.inStock
    ? `${game.name} costs ${formatMoney(game.price)} on Instant Gaming${game.discount > 0 ? `, ${game.discount}% below the ${formatMoney(game.retail)} retail price` : ""}.`
    : `${game.name} is out of stock on Instant Gaming, last seen at ${formatMoney(game.price)} on ${formatDate(game.snapshotTs)}.`;
  const low = stats ? ` Lowest tracked price ${formatMoney(stats.low.price)} (${formatDate(stats.low.snapshotTs)}).` : "";
  return igMetadata({
    title: `${game.name} price history`,
    description: `${price}${low} Daily ${game.type} key price and stock history.`,
    path: gameHref(game.id, game.url),
  });
}

export default async function GamePage({ params }: Props) {
  const param = decodeParam((await params).game);
  const data = await loadGame(param);
  if (!data) notFound();
  if (param !== data.canonical) permanentRedirect(`/stats/ig/games/${data.canonical}`);

  const { game, history } = data;
  const stats = priceStats(history);
  const url = `${SITE_URL}${gameHref(game.id, game.url)}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Product",
              name: game.name,
              url,
              image: coverUrl(game.id, game.url, "616x353"),
              category: game.categories.length > 0 ? game.categories.join(", ") : undefined,
              brand: { "@type": "Brand", name: game.type },
              offers: {
                "@type": "Offer",
                price: game.price.toFixed(2),
                priceCurrency: "EUR",
                availability: game.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                url: productLink(game.id, game.url),
                seller: { "@type": "Organization", name: "Instant Gaming" },
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Price Tracker", item: `${SITE_URL}/stats/ig` },
                { "@type": "ListItem", position: 2, name: "Games", item: `${SITE_URL}/stats/ig/games` },
                { "@type": "ListItem", position: 3, name: game.name, item: url },
              ],
            },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-ig-light">
        <Link href="/stats/ig" className="hover:text-white">Price Tracker</Link>
        <span className="mx-2 text-ig-medium-light">›</span>
        <Link href="/stats/ig/games" className="hover:text-white">Games</Link>
        <span className="mx-2 text-ig-medium-light">›</span>
        <span className="text-ig-very-light">{game.name}</span>
      </nav>

      <article className="overflow-hidden rounded-ig bg-ig-dark">
        <GameDetails game={game} history={history} />
      </article>

      {stats ? (
        <Panel title={`About the ${game.name} price data`}>
          <p className="text-ig-very-light">
            The tracker has recorded the Instant Gaming price of {game.name} ({game.type}) every day since {formatDate(stats.since)}.
            The lowest price seen was <strong className="text-white">{formatMoney(stats.low.price)}</strong> on {formatDate(stats.low.snapshotTs)}, the highest {formatMoney(stats.high.price)} on {formatDate(stats.high.snapshotTs)}.
            {stats.stockPct !== null ? <> It was in stock on {stats.stockPct}% of the tracked days.</> : null}
            {" "}Data older than a month is kept as weekly averages.
          </p>
          <Link href="/stats/ig/games" className="mt-4 inline-block font-bold text-ig-hover hover:underline">Browse all tracked games →</Link>
        </Panel>
      ) : null}
    </>
  );
}
