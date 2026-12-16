import type { Frame } from './types';
import { paint, roundRect } from './util';

const INK = '#241820';

export const PAL = {
  skin: '#F6CDB5',
  skinShade: '#E7B08E',
  blush: 'rgba(214, 96, 86, 0.45)',
  hair: '#5A3B2E',
  hairDeep: '#3E291F',
  shirt: '#0064BF',
  shirtDeep: '#004E96',
  cap: '#0064BF',
  capDeep: '#084E8F',
  brimUnder: '#003E78',
  shorts: '#7C3450',
  sock: '#D4202C',
  stripe: '#1A1A1A',
  shoe: '#1B1B1B',
  sole: '#F4F4F4',
  gold: '#E6C36A',
  mouth: '#6A2436',
  tongue: '#E48D98',
  teeth: '#FFF8F3',
  pillow: '#F3E6D0',
  pillowDeep: '#E4D0B4',
};

type Pose = { upper: number; bend: number };

const FRONT: Record<'up' | 'mid' | 'down' | 'sleepy', Pose> = {
  up: { upper: 2.45, bend: 0.28 },
  mid: { upper: 0.58, bend: 0.5 },
  down: { upper: 0.18, bend: 0.08 },
  sleepy: { upper: 0.06, bend: 0.16 },
};

const SIDE: Record<'up' | 'mid' | 'down' | 'sleepy', { a: number; b: number; leg: number }> = {
  up: { a: -2.5, b: 0.35, leg: -0.35 },
  mid: { a: -0.35, b: 0.55, leg: 0.08 },
  down: { a: 0.85, b: 0.45, leg: 0.32 },
  sleepy: { a: 0.35, b: 0.2, leg: 0.12 },
};

function dest(x: number, y: number, a: number, len: number): [number, number] {
  return [x + Math.cos(a) * len, y + Math.sin(a) * len];
}

function limb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width + 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lw = 3.5,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  paint(ctx, fill, INK, lw);
}

/** A blocky letter Z. This is the game's own mark. */
export function strokeZ(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  weight: number,
  color = '#ffffff',
): void {
  const draw = (ox: number, oy: number, style: string) => {
    ctx.beginPath();
    ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + w + ox, y + oy);
    ctx.lineTo(x + ox, y + h + oy);
    ctx.lineTo(x + w + ox, y + h + oy);
    ctx.lineWidth = weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = style;
    ctx.stroke();
  };
  draw(1.4, 1.8, 'rgba(90, 12, 18, 0.35)');
  draw(0, 0, color);
}

/** SleepTest mark: an open ring with a pulse running through the gap. */
function drawSleepMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  const draw = (ox: number, oy: number, color: string) => {
    ctx.save();
    ctx.translate(x + ox, y + oy);
    const r = size * 0.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.7, size * 0.15);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0.85, Math.PI * 2 - 0.7);
    ctx.stroke();
    const y0 = r * 0.05;
    ctx.lineWidth = Math.max(1.5, size * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, y0);
    ctx.lineTo(-r * 0.5, y0);
    ctx.lineTo(-r * 0.36, y0 - r * 0.26);
    ctx.lineTo(-r * 0.22, y0);
    ctx.lineTo(-r * 0.04, y0 - r * 0.82);
    ctx.lineTo(r * 0.16, y0 + r * 0.68);
    ctx.lineTo(r * 0.34, y0);
    ctx.lineTo(r * 0.5, y0 - r * 0.2);
    ctx.lineTo(r * 0.66, y0);
    ctx.lineTo(r * 1.12, y0);
    ctx.stroke();
    ctx.restore();
  };
  draw(0.8, 1, 'rgba(0, 36, 82, 0.4)');
  draw(0, 0, '#FFFFFF');
}

export function drawZee(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color = '#ffffff',
): void {
  const w = size;
  const h = size * 0.78;
  strokeZ(ctx, x - w / 2, y - h / 2, w, h, Math.max(2, size * 0.16), color);
}

/** Real laugh-squint: corners lifted, cheek pushed up. outer is -1 or 1, away from the nose. */
function squint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s = 1,
  outer: -1 | 1 = 1,
): void {
  ctx.lineCap = 'round';
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PAL.blush;
  ctx.beginPath();
  ctx.ellipse(0, 5 * s, 11 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.hairDeep;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-10 * s, -1 * s);
  ctx.quadraticCurveTo(0, 5 * s, 10 * s, -1 * s);
  ctx.stroke();
  ctx.lineWidth = 1.3 * s;
  const ox = outer * 11 * s;
  ctx.beginPath();
  ctx.moveTo(ox, -1 * s);
  ctx.lineTo(ox + outer * 4 * s, -3 * s);
  ctx.moveTo(ox, 1.5 * s);
  ctx.lineTo(ox + outer * 4.5 * s, 2 * s);
  ctx.stroke();
  ctx.restore();
}

function sleepyEye(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.hairDeep;
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y);
  ctx.quadraticCurveTo(x, y + 3 * s, x + 9 * s, y);
  ctx.stroke();
  ctx.fillStyle = PAL.hairDeep;
  ctx.beginPath();
  ctx.ellipse(x, y + 2.4 * s, 5.5 * s, 1.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 7 * s);
  ctx.quadraticCurveTo(x, y - 9 * s, x + 8 * s, y - 6 * s);
  ctx.stroke();
}

function watch(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  roundRect(ctx, -6, -10, 12, 20, 4);
  paint(ctx, '#1A1A1A', INK, 2.5);
  roundRect(ctx, -5, -7, 10, 13, 2.5);
  ctx.fillStyle = '#1C2A2E';
  ctx.fill();
  ctx.fillStyle = '#9AD7CF';
  ctx.fillRect(-3, -4, 6, 4);
  ctx.restore();
}

function bracelet(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.4, 7.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 5.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function frontArm(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  pose: Pose,
  accessory: 'watch' | 'gold',
): void {
  const sx = side * 48;
  const sy = -16;
  const armA = Math.PI / 2 - side * pose.upper;
  const foreA = armA + side * pose.bend;
  const [ex, ey] = dest(sx, sy, armA, 16);
  const [kx, ky] = dest(ex, ey, armA, 26);
  const [hx, hy] = dest(kx, ky, foreA, 28);
  limb(ctx, sx, sy, ex, ey, 18, PAL.shirt);
  limb(ctx, ex, ey, kx, ky, 14, PAL.skin);
  limb(ctx, kx, ky, hx, hy, 13, PAL.skin);
  dot(ctx, hx, hy, 8, PAL.skin, 3);
  const wx = kx + (hx - kx) * 0.78;
  const wy = ky + (hy - ky) * 0.78;
  if (accessory === 'watch') watch(ctx, wx, wy, foreA);
  else bracelet(ctx, wx, wy, foreA);
}

function frontShoe(ctx: CanvasRenderingContext2D, x: number, y: number, side: -1 | 1): void {
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, -14, 7, 32, 8, 3);
  paint(ctx, PAL.sole, INK, 3);
  roundRect(ctx, -13, -7, 28, 16, 7);
  paint(ctx, PAL.shoe, INK, 3);
  ctx.strokeStyle = PAL.sole;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(side * -2, 3);
  ctx.quadraticCurveTo(side * 8, -2, side * 13, 2);
  ctx.stroke();
  ctx.fillStyle = PAL.sole;
  ctx.beginPath();
  ctx.ellipse(11, -1, 4.2, 3.2, side * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  ctx.lineTo(-2, 1);
  ctx.moveTo(2, -5);
  ctx.lineTo(2, 1);
  ctx.stroke();
  ctx.restore();
}

function frontLeg(ctx: CanvasRenderingContext2D, side: -1 | 1, spread: number): void {
  const hipX = side * 15;
  const hipY = 46;
  const kneeX = side * (16 + spread);
  const kneeY = 90;
  const ankleX = side * (12 + spread * 0.4);
  const ankleY = 128;
  limb(ctx, hipX, hipY, kneeX, kneeY, 16, PAL.skin);
  limb(ctx, kneeX, kneeY, ankleX, ankleY, 13, PAL.skin);
  ctx.save();
  ctx.strokeStyle = 'rgba(58, 42, 36, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const t = 0.25 + i * 0.15;
    const x = hipX + (kneeX - hipX) * t;
    const y = hipY + (kneeY - hipY) * t;
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 5, y + 4);
  }
  ctx.stroke();
  ctx.restore();
  const sockX = kneeX + (ankleX - kneeX) * 0.48;
  const sockY = kneeY + (ankleY - kneeY) * 0.48;
  limb(ctx, sockX, sockY, ankleX, ankleY + 4, 14, PAL.sock);
  ctx.save();
  ctx.translate(sockX, sockY);
  const ang = Math.atan2(ankleY - sockY, ankleX - sockX);
  ctx.rotate(ang);
  ctx.strokeStyle = PAL.stripe;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(4, -7);
  ctx.lineTo(4, 7);
  ctx.moveTo(9, -7);
  ctx.lineTo(9, 7);
  ctx.stroke();
  ctx.restore();
  frontShoe(ctx, ankleX, ankleY + 2, side);
}

function laughMouth(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1): void {
  ctx.beginPath();
  ctx.ellipse(x, y, 18 * s, 10 * s, 0, 0, Math.PI * 2);
  paint(ctx, PAL.mouth, INK, 3);
  roundRect(ctx, x - 15 * s, y - 8 * s, 30 * s, 8 * s, 3);
  ctx.fillStyle = PAL.teeth;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 50, 40, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const dx of [-9, -3, 3, 9]) {
    ctx.moveTo(x + dx * s, y - 8 * s);
    ctx.lineTo(x + dx * s, y - 1.5 * s);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 4.5 * s, 8 * s, 3.4 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.tongue;
  ctx.fill();
}

function ear(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, 7, 9, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3);
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 3, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.skinShade;
  ctx.fill();
}

function jawBeard(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = PAL.hair;
  for (const [x, y, rx, ry, rot] of [
    [-14, 30, 16, 14, -0.35],
    [14, 30, 16, 14, 0.35],
    [0, 38, 22, 13, 0],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-28, 24);
  ctx.quadraticCurveTo(-26, 42, 0, 50);
  ctx.quadraticCurveTo(26, 42, 28, 24);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function mustache(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.beginPath();
  ctx.moveTo(-16, y);
  ctx.quadraticCurveTo(-8, y - 5, 0, y + 1);
  ctx.quadraticCurveTo(8, y - 5, 16, y);
  ctx.quadraticCurveTo(8, y + 5, 0, y + 6);
  ctx.quadraticCurveTo(-8, y + 5, -16, y);
  ctx.closePath();
  paint(ctx, PAL.hair, INK, 2.5);
}

function drawFrontHead(ctx: CanvasRenderingContext2D, face: 'laugh' | 'sleepy'): void {
  ctx.beginPath();
  ctx.ellipse(0, 12, 32, 32, 0, 0, Math.PI * 2);
  paint(ctx, PAL.hair, INK, 3.5);

  ear(ctx, -34, 14);
  ear(ctx, 34, 14);

  ctx.beginPath();
  ctx.ellipse(0, 14, 28, 30, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3.5);

  ctx.fillStyle = PAL.hair;
  roundRect(ctx, -27, 6, 10, 18, 4);
  ctx.fill();
  roundRect(ctx, 17, 6, 10, 18, 4);
  ctx.fill();

  jawBeard(ctx);

  if (face === 'laugh') {
    mustache(ctx, 24);
    laughMouth(ctx, 0, 32, 1.12);
    squint(ctx, -12, 16, 1.05, -1);
    squint(ctx, 12, 16, 1.05, 1);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 28, 8, 4, 0, 0, Math.PI * 2);
    paint(ctx, PAL.mouth, INK, 2.5);
    sleepyEye(ctx, -12, 9, 1.05);
    sleepyEye(ctx, 12, 9, 1.05);
  }

  ctx.beginPath();
  ctx.moveTo(-5, 16);
  ctx.quadraticCurveTo(0, 24, 5, 16);
  ctx.quadraticCurveTo(0, 20, -5, 16);
  ctx.fillStyle = PAL.skinShade;
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 70, 55, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-2.4, 20, 1.3, 1, 0, 0, Math.PI * 2);
  ctx.ellipse(2.4, 20, 1.3, 1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-38, -28, -12, -40);
  ctx.quadraticCurveTo(0, -44, 12, -40);
  ctx.quadraticCurveTo(38, -28, 34, 0);
  ctx.quadraticCurveTo(0, -6, -34, 0);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3.5);

  ctx.beginPath();
  ctx.moveTo(-12, -36);
  ctx.lineTo(-13, -4);
  ctx.moveTo(12, -36);
  ctx.lineTo(13, -4);
  ctx.strokeStyle = 'rgba(0, 50, 110, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -42, 3.4, 0, Math.PI * 2);
  paint(ctx, PAL.capDeep, INK, 2);
  drawSleepMark(ctx, 0, -22, 18);

  ctx.beginPath();
  ctx.moveTo(-36, -8);
  ctx.quadraticCurveTo(-16, 8, 0, 10);
  ctx.quadraticCurveTo(16, 8, 36, -8);
  ctx.quadraticCurveTo(16, -1, 0, 0);
  ctx.quadraticCurveTo(-16, -1, -36, -8);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3);
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.quadraticCurveTo(0, 9, 26, -2);
  ctx.quadraticCurveTo(0, 3, -26, -2);
  ctx.closePath();
  ctx.fillStyle = PAL.brimUnder;
  ctx.fill();
}

/** Front view. Origin at the chest. About 250px tall. */
export function drawFront(ctx: CanvasRenderingContext2D, frame: Frame): void {
  const key = frame === 'faceplant' || frame === 'sleepy' ? (frame === 'sleepy' ? 'sleepy' : 'mid') : frame;
  const pose = FRONT[key === 'sleepy' ? 'sleepy' : key];
  const face = frame === 'sleepy' ? 'sleepy' : 'laugh';

  frontLeg(ctx, -1, 4);
  frontLeg(ctx, 1, 4);

  roundRect(ctx, -38, -32, 76, 72, 18);
  paint(ctx, PAL.shirt, INK, 4.5);
  ctx.beginPath();
  ctx.ellipse(0, -30, 16, 10, 0, 0, Math.PI);
  ctx.fillStyle = PAL.shirtDeep;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.ellipse(-16, -8, 14, 22, 0.2, 0, Math.PI * 2);
  ctx.fill();

  roundRect(ctx, -34, 30, 68, 40, 12);
  paint(ctx, PAL.shorts, INK, 4);
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(0, 64);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  roundRect(ctx, -13, -58, 26, 28, 10);
  paint(ctx, PAL.skin, INK, 3.5);

  frontArm(ctx, -1, pose, 'gold');
  frontArm(ctx, 1, pose, 'watch');

  drawSleepMark(ctx, 0, 6, 32);

  ctx.save();
  ctx.translate(0, -86);
  ctx.scale(1.08, 1.08);
  drawFrontHead(ctx, face);
  ctx.restore();
}

function sideArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  a: number,
  bend: number,
  accessory: 'watch' | 'gold',
  shade: boolean,
): void {
  const skin = shade ? '#E3B08E' : PAL.skin;
  const shirt = shade ? '#05529A' : PAL.shirt;
  const [ex, ey] = dest(sx, sy, a, 14);
  const [kx, ky] = dest(ex, ey, a, 24);
  const foreA = a + bend;
  const [hx, hy] = dest(kx, ky, foreA, 26);
  limb(ctx, sx, sy, ex, ey, 16, shirt);
  limb(ctx, ex, ey, kx, ky, 13, skin);
  limb(ctx, kx, ky, hx, hy, 12, skin);
  dot(ctx, hx, hy, 7, skin, 3);
  const wx = kx + (hx - kx) * 0.7;
  const wy = ky + (hy - ky) * 0.7;
  if (accessory === 'watch') watch(ctx, wx, wy, foreA);
  else bracelet(ctx, wx, wy, foreA);
}

function sideLeg(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  swing: number,
  shade: boolean,
): void {
  const thighA = Math.PI / 2 + swing;
  const kneeA = thighA + 0.28;
  const [kx, ky] = dest(hx, hy, thighA, 32);
  const [ax, ay] = dest(kx, ky, kneeA, 28);
  const skin = shade ? '#E3B08E' : PAL.skin;
  limb(ctx, hx, hy, kx, ky, 14, skin);
  limb(ctx, kx, ky, ax, ay, 12, skin);
  const [sx, sy] = dest(kx, ky, kneeA, 12);
  limb(ctx, sx, sy, ax, ay, 13, PAL.sock);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(kneeA);
  ctx.strokeStyle = PAL.stripe;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(3, -6);
  ctx.lineTo(3, 6);
  ctx.moveTo(8, -6);
  ctx.lineTo(8, 6);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(kneeA - Math.PI / 2);
  roundRect(ctx, -4, -5, 30, 12, 6);
  paint(ctx, PAL.shoe, INK, 3);
  roundRect(ctx, -4, 5, 32, 6, 3);
  paint(ctx, PAL.sole, INK, 2);
  ctx.restore();
}

function drawSideHead(ctx: CanvasRenderingContext2D, face: 'laugh' | 'sleepy'): void {
  ctx.beginPath();
  ctx.ellipse(-4, 6, 22, 22, 0, 0, Math.PI * 2);
  paint(ctx, PAL.hair, INK, 3);

  ctx.beginPath();
  ctx.ellipse(-14, 6, 6, 8, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 2.5);

  ctx.beginPath();
  ctx.ellipse(6, 6, 18, 20, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3);

  ctx.beginPath();
  ctx.moveTo(-2, 10);
  ctx.quadraticCurveTo(2, 26, 16, 22);
  ctx.quadraticCurveTo(22, 16, 16, 10);
  ctx.quadraticCurveTo(8, 16, 0, 14);
  ctx.quadraticCurveTo(-4, 12, -2, 10);
  ctx.closePath();
  paint(ctx, PAL.hair, INK, 2.5);

  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.quadraticCurveTo(-14, -34, 2, -36);
  ctx.quadraticCurveTo(18, -32, 14, -10);
  ctx.quadraticCurveTo(-2, -6, -20, -10);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3);
  ctx.beginPath();
  ctx.arc(-4, -34, 2.4, 0, Math.PI * 2);
  paint(ctx, PAL.capDeep, INK, 2);
  drawSleepMark(ctx, -4, -22, 12);

  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.quadraticCurveTo(26, -8, 38, -18);
  ctx.quadraticCurveTo(24, -4, 8, -10);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 2.5);
  ctx.beginPath();
  ctx.moveTo(8, -10);
  ctx.quadraticCurveTo(28, 0, 38, -12);
  ctx.quadraticCurveTo(24, 2, 8, -6);
  ctx.closePath();
  paint(ctx, PAL.brimUnder, INK, 2);

  if (face === 'laugh') {
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.quadraticCurveTo(16, 2, 20, 7);
    ctx.quadraticCurveTo(14, 10, 8, 6);
    ctx.closePath();
    ctx.fillStyle = PAL.hair;
    ctx.fill();
    squint(ctx, 10, -4, 0.62);
    laughMouth(ctx, 13, 12, 0.5);
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.quadraticCurveTo(24, 4, 22, 9);
    ctx.strokeStyle = PAL.skinShade;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    sleepyEye(ctx, 10, -4, 0.65);
    ctx.beginPath();
    ctx.ellipse(13, 10, 5, 3, 0.15, 0, Math.PI * 2);
    paint(ctx, PAL.mouth, INK, 2);
  }
}

/** Side view, facing right. Origin at the chest. */
export function drawSide(ctx: CanvasRenderingContext2D, frame: Frame): void {
  const key = frame === 'faceplant' ? 'mid' : frame === 'sleepy' ? 'sleepy' : frame;
  const pose = SIDE[key];
  const face = frame === 'sleepy' ? 'sleepy' : 'laugh';

  sideArm(ctx, -4, -12, pose.a - 0.15, pose.b, 'gold', true);
  sideLeg(ctx, -8, 26, pose.leg + 0.18, true);

  roundRect(ctx, -34, -28, 58, 56, 16);
  paint(ctx, PAL.shirt, INK, 4);
  drawSleepMark(ctx, 0, 0, 16);
  roundRect(ctx, -30, 16, 52, 28, 11);
  paint(ctx, PAL.shorts, INK, 4);

  sideLeg(ctx, 2, 24, pose.leg, false);

  roundRect(ctx, 8, -42, 18, 20, 7);
  paint(ctx, PAL.skin, INK, 3);

  ctx.save();
  ctx.translate(24, -50);
  drawSideHead(ctx, face);
  ctx.restore();

  sideArm(ctx, 6, -8, pose.a, pose.b, 'watch', false);
}

/** Prone on a pillow. Local y = 0 is the floor line. */
export function drawFaceplant(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.beginPath();
  ctx.ellipse(8, -16, 78, 22, 0, 0, Math.PI * 2);
  paint(ctx, PAL.pillow, INK, 4);
  ctx.beginPath();
  ctx.ellipse(20, -18, 28, 8, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(36, -12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.pillowDeep;
  ctx.fill();

  sideLeg(ctx, -46, -36, -0.9, true);
  sideLeg(ctx, -36, -34, -0.4, false);

  roundRect(ctx, -50, -58, 78, 32, 14);
  paint(ctx, PAL.shorts, INK, 4);
  roundRect(ctx, -20, -64, 70, 36, 16);
  paint(ctx, PAL.shirt, INK, 4);
  drawSleepMark(ctx, 16, -48, 16);

  sideArm(ctx, -10, -52, Math.PI * 0.15, 0.4, 'gold', true);
  sideArm(ctx, 20, -50, 0.15, 0.7, 'watch', false);

  ctx.save();
  ctx.translate(48, -16);
  ctx.rotate(1.05);
  drawSideHead(ctx, 'sleepy');
  ctx.restore();

  const bob = Math.sin(time * 2.2);
  drawZee(ctx, 96, -78 + bob * 2, 12, 'rgba(247,241,229,0.9)');
  drawZee(ctx, 112, -98 + bob * 3, 16, 'rgba(246,231,193,0.95)');
  drawZee(ctx, 130, -122 + bob * 4, 22, '#F7F1E5');
}
