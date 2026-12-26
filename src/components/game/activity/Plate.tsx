import type { CSSProperties } from "react";
import { Cam } from "../camera/Cameras";
import type { Player } from "./types";

/** Player box like in the newer games: camera, else the drawing from the lobby, else the Discord picture. [size] = px per em, it is 15 × 8.6 em */
export function Plate({ player, drawing, size, tag, you }: { player: Player; drawing?: string; size: number; tag?: string; you?: boolean }) {
  const src = drawing || player.avatar;
  const label = player.online ? tag : "Offline";
  return (
    <div className={`plate ${player.online ? "" : "plate-off"}`} style={{ "--size": `${size}px`, "--c": player.color } as CSSProperties}>
      <div className="plate-cam">
        <Cam id={player.id}>
          <span className="plate-blur" style={{ backgroundImage: `url(${src})` }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" />
        </Cam>
      </div>
      {label && <span className="plate-tag">{label}</span>}
      <span className="plate-name">{player.name}{you && <small> (du)</small>}</span>
    </div>
  );
}
