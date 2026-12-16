export const INK = '#241820';

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(a: string, b: string, t: number): string {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  if (w < 0) {
    x += w;
    w = -w;
  }
  if (h < 0) {
    y += h;
    h = -h;
  }
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function paint(
  ctx: CanvasRenderingContext2D,
  fill: string,
  stroke = INK,
  lw = 4,
): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function circleHitsRect(
  cx: number,
  cy: number,
  r: number,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const nx = clamp(cx, x, x + w);
  const ny = clamp(cy, y, y + h);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

export function ellipseHitsRect(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  if (rx <= 0 || ry <= 0 || w <= 0 || h <= 0) return false;
  const sy = rx / ry;
  return circleHitsRect(cx, cy * sy, rx, x, y * sy, w, h * sy);
}

export function computeLayout(
  cssW: number,
  cssH: number,
  dpr: number,
): import('./types').Layout {
  const pdpr = Math.min(Math.max(dpr || 1, 1), 2.5);
  let worldH = 720;
  let worldW = cssH > 0 ? (cssW / cssH) * worldH : 720;
  if (worldW < 460) {
    worldW = 460;
    worldH = cssW > 0 ? (cssH / cssW) * worldW : 720;
  }
  const scale = worldW > 0 ? cssW / worldW : 1;
  const vs = worldH / 720;
  const hs = clamp(worldW / 900, 0.7, 1.25);
  const floorY = worldH - 78 * vs;
  const ceilY = 32 * vs;
  const guyX = clamp(worldW * 0.24, 100, 270);
  return {
    dpr: pdpr,
    scale,
    worldW,
    worldH,
    vs,
    hs,
    floorY,
    ceilY,
    guyX,
    hitRx: 18 * vs,
    hitRy: 30 * vs,
    gravity: 1080 * vs,
    puffSpeed: 400 * vs,
    maxFall: 620 * vs,
  };
}
