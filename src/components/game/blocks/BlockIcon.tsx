"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ATLAS, BLOCK } from "./types";

/** One block from the icon atlas, scaled with crisp pixels */
export default function BlockIcon({ id, size = 48, className = "", style }: { id: string; size?: number; className?: string; style?: CSSProperties }) {
  const block = BLOCK.get(id);
  if (!block) return <span className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size, ...style }} />;
  return (
    <span
      role="img"
      aria-label={block.de}
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: "url(/img/mc/blocks.png)",
        backgroundSize: `${ATLAS.columns * size}px ${ATLAS.rows * size}px`,
        backgroundPosition: `-${(block.index % ATLAS.columns) * size}px -${Math.floor(block.index / ATLAS.columns) * size}px`,
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}

let atlas: Promise<HTMLImageElement> | null = null;
const loadAtlas = () => atlas ??= new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = "/img/mc/blocks.png";
});

/** A block shrunk to [res]×[res] averaged pixels and blown up again, 32 = sharp */
export function PixelBlock({ id, size, res }: { id: string; size: number; res: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => { loadAtlas().then(setImg).catch(() => {}); }, []);
  useEffect(() => {
    const block = BLOCK.get(id), ctx = canvas.current?.getContext("2d");
    if (!img || !block || !ctx) return;
    const small = document.createElement("canvas");
    small.width = small.height = res;
    const sctx = small.getContext("2d")!;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, (block.index % ATLAS.columns) * ATLAS.size, Math.floor(block.index / ATLAS.columns) * ATLAS.size, ATLAS.size, ATLAS.size, 0, 0, res, res);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(small, 0, 0, size, size);
  }, [img, id, res, size]);
  return <canvas ref={canvas} width={size} height={size} role="img" aria-label="?" style={{ width: size, height: size, imageRendering: "pixelated" }} />;
}
