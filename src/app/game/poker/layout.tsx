import type { ReactNode } from "react";
import { Bebas_Neue, Montserrat } from "next/font/google";
import "@/components/game/poker/poker.css";

const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });

export default function PokerLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${bebas.variable} ${montserrat.variable} poker flex flex-1 flex-col`}>
      <div className="pk-felt" aria-hidden />
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}
