import type { ReactNode } from "react";
import { Caveat_Brush, Londrina_Solid, Nunito } from "next/font/google";
import Scenery from "@/components/game/whoami/Scenery";
import "@/components/game/whoami/whoami.css";

const londrina = Londrina_Solid({ subsets: ["latin"], weight: ["400", "900"], variable: "--font-londrina" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });
const caveat = Caveat_Brush({ subsets: ["latin"], weight: "400", variable: "--font-caveat" });

export default function WhoamiLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${londrina.variable} ${nunito.variable} ${caveat.variable} whoami flex flex-1 flex-col`}>
      <Scenery />
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}
