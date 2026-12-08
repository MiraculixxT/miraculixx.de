import { NextResponse } from "next/server";
import { getGiveaways } from "@/components/stats/ig/giveawaysSource";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getGiveaways(), { headers: { "Cache-Control": "public, max-age=300" } });
}
