import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Unbounded } from "next/font/google";
import Stage from "@/components/game/Stage";
import GameGate from "@/components/game/GameGate";

export const metadata: Metadata = { title: "Games", robots: { index: false, follow: false }, alternates: { canonical: null } };

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const unbounded = Unbounded({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-unbounded" });

export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="de" className={`${inter.variable} ${unbounded.variable} relative flex min-h-screen flex-col bg-show-bg font-inter text-show-text`}>
      <Stage />
      <div className="relative z-10 flex flex-1 flex-col">
        <GameGate>{children}</GameGate>
      </div>
    </div>
  );
}
