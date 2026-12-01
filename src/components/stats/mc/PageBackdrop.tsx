"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const FADE = "linear-gradient(180deg, #000 0%, transparent 100%)";

/** Average color of an image, transparent pixels ignored. Null when it cannot be read (CORS, broken image) */
function averageColor(src: string): Promise<[number, number, number] | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, size, size);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        let [r, g, b, weight] = [0, 0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) {
          const a = pixels[i + 3] / 255;
          if (a < 0.1) continue;
          r += pixels[i] * a;
          g += pixels[i + 1] * a;
          b += pixels[i + 2] * a;
          weight += a;
        }
        resolve(weight ? [r / weight, g / weight, b / weight].map(Math.round) as [number, number, number] : null);
      } catch {
        resolve(null);
      }
    };
    img.src = src;
  });
}

/** Decorative background behind the page top: a wallpaper or a gradient in the average color of an icon */
export default function PageBackdrop({ image, icon }: { image?: string; icon?: string | null }) {
  const [color, setColor] = useState<{ src: string; rgb: [number, number, number] } | null>(null);

  useEffect(() => {
    if (!icon) return;
    let alive = true;
    averageColor(icon).then((rgb) => alive && rgb && setColor({ src: icon, rgb }));
    return () => { alive = false; };
  }, [icon]);

  if (image) {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] overflow-hidden" style={{ maskImage: FADE, WebkitMaskImage: FADE }}>
        <Image src={image} alt="" fill priority sizes="100vw" className="object-cover object-center opacity-40" />
      </div>
    );
  }
  const rgb = color && color.src === icon ? color.rgb.join(" ") : null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem] transition-opacity duration-700"
      style={{ opacity: rgb ? 1 : 0, background: rgb ? `linear-gradient(180deg, rgb(${rgb} / 0.35) 0%, rgb(${rgb} / 0.12) 45%, transparent 100%)` : undefined }}
    />
  );
}
