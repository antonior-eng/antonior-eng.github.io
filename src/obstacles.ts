import type { Kind, LocalRect } from './types';
import { clamp, mulberry32, paint, roundRect } from './util';
import { drawZee } from './character';

const INK = '#241820';

const PILLOW_COLORS = ['#F4E4D4', '#E3CFF5', '#F6C3D0', '#C9DFF6', '#F6D7B0', '#D7EBDD'];
const BLANKET_COLORS = ['#2E4478', '#E7D5C4', '#8E3A4A', '#D9C6A6', '#24345C', '#C46B55'];

export type StackKind = Exclude<Kind, 'bed'>;

export function kindWidth(kind: StackKind): number {
  switch (kind) {
    case 'pillow':
      return 112;
    case 'blanket':
      return 124;
    case 'mug':
      return 102;
    case 'clock':
      return 118;
    case 'teddy':
      return 132;
    case 'lamp':
      return 92;
  }
}

export function bedSpec(w: number, gapBot: number, floorY: number, vs: number) {
  const headW = 26 * vs;
  const footW = 22 * vs;
  const mattressTop = gapBot + 48 * vs;
  return {
    head: { x: 14, y: gapBot, w: headW, h: floorY - gapBot + 8 },
    foot: {
      x: w - footW - 14,
      y: gapBot + 22 * vs,
      w: footW,
      h: floorY - (gapBot + 22 * vs) + 8,
    },
    mattress: { x: 8, y: mattressTop, w: w - 16, h: floorY - mattressTop + 12 },
  };
}

export function bedRects(w: number, gapBot: number, floorY: number, vs: number): LocalRect[] {
  const s = bedSpec(w, gapBot, floorY, vs);
  return [s.head, s.foot, s.mattress];
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  kind: Kind,
  x: number,
  w: number,
  gapTop: number,
  gapBot: number,
  floorY: number,
  seed: number,
  time: number,
  vs: number,
): void {
  if (kind === 'bed') {
    drawBed(ctx, x, w, gapBot, floorY, vs, time);
    return;
  }
  if (gapTop > 8) {
    drawRegion(ctx, kind, x, -30, w, gapTop + 30, 'bottom', seed, time);
    extras(ctx, kind, x, w, gapTop, 'bottom', time);
  }
  const bh = floorY - gapBot + 16;
  if (bh > 8) {
    drawRegion(ctx, kind, x, gapBot, w, bh, 'top', seed + 17, time);
    extras(ctx, kind, x, w, gapBot, 'top', time);
  }
}

function extras(
  ctx: CanvasRenderingContext2D,
  kind: StackKind,
  x: number,
  w: number,
  edgeY: number,
  edge: 'top' | 'bottom',
  time: number,
): void {
  const cx = x + w / 2;
  if (kind === 'mug') {
    const dir = edge === 'top' ? -1 : 1;
    steam(ctx, cx, edgeY, dir, time);
  } else if (kind === 'lamp') {
    const dir = edge === 'top' ? -1 : 1;
    glow(ctx, cx, edgeY, dir);
  }
}

function drawRegion(
  ctx: CanvasRenderingContext2D,
  kind: StackKind,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: 'top' | 'bottom',
  seed: number,
  time: number,
): void {
  ctx.save();
  blob(ctx, x, y, w, h, edge);
  ctx.clip();
  if (kind === 'pillow') fillPillows(ctx, x, y, w, h, seed, edge);
  else if (kind === 'blanket') fillBlankets(ctx, x, y, w, h, seed);
  else {
    fillPillows(ctx, x, y, w, h, seed + 3, edge);
    drawHero(ctx, kind, x, y, w, h, edge, time);
  }
  ctx.restore();
  blob(ctx, x, y, w, h, edge);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function blob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: 'top' | 'bottom',
): void {
  const r = Math.min(32, w * 0.28, Math.max(8, h * 0.45));
  const inner = Math.min(10, r);
  const rt = edge === 'top' ? r : inner;
  const rb = edge === 'bottom' ? r : inner;
  ctx.beginPath();
  ctx.moveTo(x + rt, y);
  ctx.lineTo(x + w - rt, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rt);
  ctx.lineTo(x + w, y + h - rb);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rb, y + h);
  ctx.lineTo(x + rb, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rb);
  ctx.lineTo(x, y + rt);
  ctx.quadraticCurveTo(x, y, x + rt, y);
  ctx.closePath();
}

function pillow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  rot: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  roundRect(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.34);
  paint(ctx, color, INK, 3.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.26, h * 0.16, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, -h * 0.16, w * 0.14, h * 0.1, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fillPillows(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  edge: 'top' | 'bottom',
): void {
  const rng = mulberry32(seed);
  const ph = clamp(w * 0.42, 26, 58);
  const n = Math.max(2, Math.ceil(h / (ph * 0.62)));
  for (let i = n - 1; i >= 0; i--) {
    const along = ((i + 0.42) * h) / n;
    const cy = edge === 'top' ? y + along : y + h - along;
    const col = PILLOW_COLORS[Math.floor(rng() * PILLOW_COLORS.length)];
    const rot = i === 0 ? 0 : (rng() - 0.5) * 0.12;
    const ox = (i % 2 === 0 ? -1 : 1) * w * 0.04;
    pillow(ctx, x + w / 2 + ox, cy, w * 0.88, ph, col, rot);
  }
}

function fillBlankets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
): void {
  const rng = mulberry32(seed);
  let yy = y - 6;
  let i = 0;
  while (yy < y + h + 8 && i < 24) {
    const color = BLANKET_COLORS[Math.floor(rng() * BLANKET_COLORS.length)];
    const bh = 24 + rng() * 16;
    ctx.beginPath();
    ctx.moveTo(x - 4, yy);
    for (let s = 0; s <= 8; s++) {
      const px = x - 4 + ((w + 8) * s) / 8;
      const py = yy + Math.sin(s * 1.2 + i) * 5;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w + 4, yy + bh);
    ctx.lineTo(x - 4, yy + bh);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    yy += bh * 0.82;
    i++;
  }
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  kind: StackKind,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: 'top' | 'bottom',
  time: number,
): void {
  const size = Math.min(w * 0.98, h - 6, 168);
  if (size < 28) return;
  const cx = x + w / 2;
  const top = edge === 'top' ? y + 2 : y + h - size - 2;
  if (kind === 'mug') drawMugs(ctx, x, top, w, size);
  else if (kind === 'clock') drawClock(ctx, cx, top, size);
  else if (kind === 'teddy') drawTeddy(ctx, cx, top, size);
  else if (kind === 'lamp') {
    if (edge === 'top') drawFloorLamp(ctx, cx, y, h, w);
    else drawPendant(ctx, cx, y, h, time);
  }
}

function drawMugs(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  w: number,
  h: number,
): void {
  const colors = ['#F7F3EC', '#D7E3D4', '#E7C8A2', '#E26A62', '#F0E2C8'];
  const mh = Math.min(54, h * 0.55);
  const count = Math.max(1, Math.floor(h / (mh * 0.82)));
  for (let i = count - 1; i >= 0; i--) {
    const my = top + i * mh * 0.78;
    mug(ctx, x + w * 0.08, my, w * 0.84, mh, colors[i % colors.length], i % 2 === 0);
  }
}

function mug(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  handleRight: boolean,
): void {
  const bw = w * 0.62;
  const bx = x + (handleRight ? w * 0.06 : w * 0.28);
  const by = y + h * 0.16;
  const bh = h * 0.78;
  roundRect(ctx, bx, by, bw, bh, 8);
  paint(ctx, color, INK, 3);
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + 2, bw / 2, h * 0.12, 0, 0, Math.PI * 2);
  paint(ctx, color, INK, 3);
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + 2, bw * 0.36, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4A2C22';
  ctx.fill();
  ctx.beginPath();
  const hx = handleRight ? bx + bw - 2 : bx + 2;
  const dir = handleRight ? 1 : -1;
  ctx.arc(hx, by + bh * 0.5, bh * 0.28, dir > 0 ? -1.2 : Math.PI + 1.2, dir > 0 ? 1.2 : Math.PI - 1.2, dir < 0);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawClock(ctx: CanvasRenderingContext2D, cx: number, top: number, size: number): void {
  const bodyR = size * 0.26;
  const bodyY = top + size * 0.46;
  const bellR = size * 0.11;
  const bellY = top + bellR + 2;
  ctx.beginPath();
  ctx.arc(cx - bodyR * 0.72, bellY, bellR, 0, Math.PI * 2);
  paint(ctx, '#E8C56A', INK, 3);
  ctx.beginPath();
  ctx.arc(cx + bodyR * 0.72, bellY, bellR, 0, Math.PI * 2);
  paint(ctx, '#E8C56A', INK, 3);
  ctx.beginPath();
  ctx.moveTo(cx, bellY - 2);
  ctx.lineTo(cx, bellY - bellR - 6);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, bellY - bellR - 6, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#C4554A';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, bodyY, bodyR, 0, Math.PI * 2);
  paint(ctx, '#F4EFE6', INK, 4);
  ctx.beginPath();
  ctx.arc(cx, bodyY, bodyR * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF8';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, bodyY);
  ctx.lineTo(cx, bodyY - bodyR * 0.45);
  ctx.moveTo(cx, bodyY);
  ctx.lineTo(cx + bodyR * 0.38, bodyY + bodyR * 0.12);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#C4554A';
  ctx.beginPath();
  ctx.arc(cx, bodyY, 2.4, 0, Math.PI * 2);
  ctx.fill();
  const footY = top + size - 8;
  roundRect(ctx, cx - bodyR * 0.7, footY, 10, 8, 2);
  paint(ctx, '#333', INK, 2);
  roundRect(ctx, cx + bodyR * 0.35, footY, 10, 8, 2);
  paint(ctx, '#333', INK, 2);
}

function drawTeddy(ctx: CanvasRenderingContext2D, cx: number, top: number, size: number): void {
  const headR = size * 0.22;
  const headY = top + headR + 4;
  const bodyW = size * 0.62;
  const bodyH = size * 0.42;
  const bodyY = headY + headR * 0.7;
  ctx.beginPath();
  ctx.arc(cx - headR * 0.72, headY - headR * 0.7, headR * 0.38, 0, Math.PI * 2);
  paint(ctx, '#C48A55', INK, 3);
  ctx.beginPath();
  ctx.arc(cx + headR * 0.72, headY - headR * 0.7, headR * 0.38, 0, Math.PI * 2);
  paint(ctx, '#C48A55', INK, 3);
  ctx.beginPath();
  ctx.arc(cx - headR * 0.72, headY - headR * 0.7, headR * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = '#E7C09A';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + headR * 0.72, headY - headR * 0.7, headR * 0.18, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, cx - bodyW / 2, bodyY, bodyW, bodyH, bodyW * 0.3);
  paint(ctx, '#C48A55', INK, 3.5);
  ctx.beginPath();
  ctx.ellipse(cx, bodyY + bodyH * 0.48, bodyW * 0.22, bodyH * 0.28, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F3D7B5';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  paint(ctx, '#C48A55', INK, 3.5);
  ctx.beginPath();
  ctx.ellipse(cx, headY + headR * 0.28, headR * 0.48, headR * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F3D7B5';
  ctx.fill();
  ctx.fillStyle = '#5C3A2E';
  ctx.beginPath();
  ctx.arc(cx - headR * 0.28, headY - 1, 2.4, 0, Math.PI * 2);
  ctx.arc(cx + headR * 0.28, headY - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, headY + headR * 0.22, 4, 3, 0, 0, Math.PI * 2);
  paint(ctx, '#5C3A2E', INK, 2);
  ctx.strokeStyle = '#5C3A2E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, headY + headR * 0.38, 5, 0.15, Math.PI - 0.15);
  ctx.stroke();
  roundRect(ctx, cx - bodyW * 0.62, bodyY + 6, bodyW * 0.28, bodyH * 0.45, 8);
  paint(ctx, '#C48A55', INK, 3);
  roundRect(ctx, cx + bodyW * 0.34, bodyY + 6, bodyW * 0.28, bodyH * 0.45, 8);
  paint(ctx, '#C48A55', INK, 3);
}

function drawFloorLamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  h: number,
  w: number,
): void {
  const shadeTop = y + 4;
  const shadeH = Math.min(36, h * 0.28);
  ctx.fillStyle = '#C9A24E';
  ctx.fillRect(cx - 3, shadeTop + shadeH, 6, Math.max(10, h - shadeH - 28));
  roundRect(ctx, cx - 16, y + h - 18, 32, 12, 4);
  paint(ctx, '#C9A24E', INK, 3);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.28, shadeTop + shadeH);
  ctx.lineTo(cx + w * 0.28, shadeTop + shadeH);
  ctx.lineTo(cx + w * 0.18, shadeTop);
  ctx.lineTo(cx - w * 0.18, shadeTop);
  ctx.closePath();
  paint(ctx, '#F6E7C1', INK, 3);
}

function drawPendant(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  h: number,
  time: number,
): void {
  const bob = Math.sin(time * 1.4) * 3;
  const shadeBot = y + h - 4;
  const shadeH = Math.min(34, h * 0.35);
  ctx.strokeStyle = '#C9A24E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx + bob, shadeBot - shadeH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 22 + bob, shadeBot - shadeH);
  ctx.lineTo(cx + 22 + bob, shadeBot - shadeH);
  ctx.lineTo(cx + 34 + bob, shadeBot);
  ctx.lineTo(cx - 34 + bob, shadeBot);
  ctx.closePath();
  paint(ctx, '#F6E7C1', INK, 3);
}

function steam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  time: number,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 12;
    const sway = Math.sin(time * 2.2 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x + ox, y);
    ctx.bezierCurveTo(
      x + ox + 8 + sway,
      y + dir * 16,
      x + ox - 8 - sway,
      y + dir * 32,
      x + ox + sway,
      y + dir * 48,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number): void {
  const g = ctx.createRadialGradient(x, y, 4, x, y + dir * 10, 70);
  g.addColorStop(0, 'rgba(255, 214, 140, 0.38)');
  g.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y + dir * 8, 70, 0, Math.PI * 2);
  ctx.fill();
}

function drawBed(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  gapBot: number,
  floorY: number,
  vs: number,
  time: number,
): void {
  drawMobile(ctx, x + w * 0.5, 8, time);
  const s = bedSpec(w, gapBot, floorY, vs);
  const wood = '#6B4226';
  const woodDeep = '#4E3018';

  roundRect(ctx, x + s.head.x, s.head.y, s.head.w, s.head.h, 8);
  paint(ctx, wood, INK, 3.5);
  roundRect(ctx, x + s.foot.x, s.foot.y, s.foot.w, s.foot.h, 6);
  paint(ctx, woodDeep, INK, 3);

  const my = s.mattress.y;
  roundRect(ctx, x + s.mattress.x, my, s.mattress.w, s.mattress.h, 10);
  paint(ctx, '#F7F4EF', INK, 3.5);

  const blanketH = Math.min(s.mattress.h * 0.55, 46 * vs);
  roundRect(ctx, x + s.mattress.x + 4, my + 18 * vs, s.mattress.w - 8, blanketH, 8);
  paint(ctx, '#6E7BB5', INK, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + s.mattress.x + 10, my + 22 * vs, s.mattress.w * 0.3, 4);

  const pillowW = Math.min(48 * vs, w * 0.22);
  roundRect(ctx, x + s.head.x + s.head.w + 6, my + 4, pillowW, 22 * vs, 8);
  paint(ctx, '#F3E6D0', INK, 3);

  const zx = x + s.head.x + s.head.w + pillowW * 0.6;
  const zy = my - ((time * 22) % (36 * vs));
  drawZee(ctx, zx, zy, 12 * vs, 'rgba(247,241,229,0.85)');
  drawZee(ctx, zx + 16, zy - 16, 16 * vs, 'rgba(246,231,193,0.9)');
}

function drawMobile(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.strokeStyle = '#C6B49A';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y + 28);
  ctx.moveTo(x - 36, y + 28);
  ctx.lineTo(x + 36, y + 28);
  ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    const sx = x + i * 28;
    const bob = Math.sin(time * 1.5 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(sx, y + 28);
    ctx.lineTo(sx, y + 52 + bob);
    ctx.stroke();
    ctx.fillStyle = i === 0 ? '#F6E7C1' : '#F7F1E5';
    ctx.beginPath();
    ctx.arc(sx, y + 58 + bob, i === 0 ? 8 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#C6B49A';
    ctx.lineWidth = 3;
  }
}
