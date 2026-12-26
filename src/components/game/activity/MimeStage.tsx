import { useFxGlow } from "../fx";
import { Cam } from "../camera/Cameras";
import { Plate } from "./Plate";
import type { Player } from "./types";

/** Takes the place of the drawing board, shows the whole camera picture without cropping */
export default function MimeStage({ player, drawing, isActive }: { player: Player; drawing?: string; isActive: boolean }) {
  const glow = useFxGlow();
  return (
    <div ref={glow} className="relative aspect-video overflow-hidden rounded-3xl bg-[#090a20] shadow-[0_24px_60px_rgba(0,0,0,.35)]">
      <Cam id={player.id} contain>
        <div className="flex h-full flex-col items-center justify-center gap-8 p-4 text-center">
          <Plate player={player} drawing={drawing} size={18} />
          <p className="text-show-muted">{isActive ? "Deine Kamera ist aus, der Knopf ist unten links." : `Kein Kamerabild von ${player.name}`}</p>
        </div>
      </Cam>
    </div>
  );
}
