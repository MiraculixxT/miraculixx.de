import WhoamiGame from "@/components/game/whoami/WhoamiGame";

export const metadata = { title: "Wer bin ich?" };

export default async function WhoamiLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <WhoamiGame code={code.toUpperCase()} />;
}
