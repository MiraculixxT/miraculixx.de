import ActivityGame from "@/components/game/activity/ActivityGame";

export const metadata = { title: "Activity" };

export default async function ActivityLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ActivityGame code={code.toUpperCase()} />;
}
