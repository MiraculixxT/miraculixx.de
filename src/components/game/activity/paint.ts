import type { DrawOp } from "./types";

export const BOARD_W = 800;
export const BOARD_H = 600;

export function clear(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function paint(ctx: CanvasRenderingContext2D, op: DrawOp) {
  if (op.k === "c") return clear(ctx);
  if (op.k === "f") return floodFill(ctx, op.x, op.y, op.c);
  const p = op.p;
  if (p.length < 2) return;
  ctx.strokeStyle = op.c;
  ctx.fillStyle = op.c;
  ctx.lineWidth = op.w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (p.length === 2) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], op.w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
}

export function repaint(ctx: CanvasRenderingContext2D, ops: DrawOp[]) {
  clear(ctx);
  ops.forEach((op) => paint(ctx, op));
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** Scanline fill. The tolerance swallows most anti-aliased stroke edges */
export function floodFill(ctx: CanvasRenderingContext2D, x0: number, y0: number, color: string, tolerance = 90) {
  const { width: w, height: h } = ctx.canvas;
  const x = Math.floor(x0), y = Math.floor(y0);
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const [r, g, b] = hex(color);
  const start = (y * w + x) * 4;
  const [sr, sg, sb] = [d[start], d[start + 1], d[start + 2]];
  if (sr === r && sg === g && sb === b) return;
  const seen = new Uint8Array(w * h);
  const match = (p: number) => !seen[p] && Math.abs(d[p * 4] - sr) + Math.abs(d[p * 4 + 1] - sg) + Math.abs(d[p * 4 + 2] - sb) <= tolerance;
  const stack: number[] = [x, y];
  while (stack.length) {
    const cy = stack.pop()!;
    let cx = stack.pop()!;
    let p = cy * w + cx;
    while (cx > 0 && match(p - 1)) { cx--; p--; }
    let up = false, down = false;
    while (cx < w && match(p)) {
      seen[p] = 1;
      d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; d[p * 4 + 3] = 255;
      if (cy > 0) {
        const m = match(p - w);
        if (m && !up) stack.push(cx, cy - 1);
        up = m;
      }
      if (cy < h - 1) {
        const m = match(p + w);
        if (m && !down) stack.push(cx, cy + 1);
        down = m;
      }
      cx++;
      p++;
    }
  }
  ctx.putImageData(img, 0, 0);
}
