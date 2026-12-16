import type { Frame } from './types';
import { paint, roundRect } from './util';

const INK = '#241820';

export const PAL = {
  skin: '#F4C2A4',
  skinShade: '#E4A883',
  blush: 'rgba(226, 112, 102, 0.4)',
  hair: '#3A2A24',
  hairDeep: '#2A1E1A',
  shirt: '#E12626',
  shirtDeep: '#BE1E1E',
  cap: '#E12626',
  capDeep: '#B41919',
  brimUnder: '#8E1518',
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

function squint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s = 1,
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PAL.hairDeep;
  ctx.lineWidth = 2.3 * s;
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y - 11 * s);
  ctx.quadraticCurveTo(x - 1 * s, y - 17 * s, x + 12 * s, y - 10 * s);
  ctx.stroke();
  ctx.lineWidth = 4.4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y + 2 * s);
  ctx.quadraticCurveTo(x, y - 8 * s, x + 12 * s, y + 2 * s);
  ctx.stroke();
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y + 5.5 * s);
  ctx.quadraticCurveTo(x, y + 0.5 * s, x + 8 * s, y + 5.5 * s);
  ctx.stroke();
  ctx.lineWidth = 1.7 * s;
  ctx.beginPath();
  ctx.moveTo(x + 12 * s, y - 1 * s);
  ctx.lineTo(x + 17 * s, y - 4 * s);
  ctx.moveTo(x + 12 * s, y + 3 * s);
  ctx.lineTo(x + 17 * s, y + 4 * s);
  ctx.stroke();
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
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.2, 6.5, 0, 0, Math.PI * 2);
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
  const wx = kx + (hx - kx) * 0.62;
  const wy = ky + (hy - ky) * 0.62;
  if (accessory === 'watch') watch(ctx, wx, wy, foreA);
  else bracelet(ctx, wx, wy, foreA);
}

function frontShoe(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, -16, 6, 34, 9, 4);
  paint(ctx, PAL.sole, INK, 3);
  roundRect(ctx, -14, -8, 30, 16, 8);
  paint(ctx, PAL.shoe, INK, 3);
  ctx.fillStyle = PAL.sole;
  ctx.fillRect(-3, -3, 7, 2);
  ctx.restore();
}

function frontLeg(ctx: CanvasRenderingContext2D, side: -1 | 1, spread: number): void {
  const hipX = side * 15;
  const hipY = 40;
  const kneeX = side * (18 + spread);
  const kneeY = 76;
  const ankleX = side * (14 + spread * 0.5);
  const ankleY = 108;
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
  frontShoe(ctx, ankleX, ankleY + 2);
}

function laughMouth(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1): void {
  ctx.beginPath();
  ctx.ellipse(x, y, 16 * s, 13 * s, 0, 0, Math.PI * 2);
  paint(ctx, PAL.mouth, INK, 3.5);
  roundRect(ctx, x - 12 * s, y - 10 * s, 24 * s, 9 * s, 3);
  ctx.fillStyle = PAL.teeth;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 40, 40, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 10 * s);
  ctx.lineTo(x - 4 * s, y - 2 * s);
  ctx.moveTo(x + 4 * s, y - 10 * s);
  ctx.lineTo(x + 4 * s, y - 2 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.tongue;
  ctx.fill();
}

function drawFrontHead(ctx: CanvasRenderingContext2D, face: 'laugh' | 'sleepy'): void {
  ctx.beginPath();
  ctx.ellipse(0, 10, 36, 34, 0, 0, Math.PI * 2);
  paint(ctx, PAL.hairDeep, INK, 4);

  ctx.beginPath();
  ctx.ellipse(-33, 8, 8, 11, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3);
  ctx.beginPath();
  ctx.ellipse(33, 8, 8, 11, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3);

  ctx.beginPath();
  ctx.ellipse(0, 4, 31, 33, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 4);

  ctx.fillStyle = PAL.hair;
  roundRect(ctx, -30, 2, 9, 22, 4);
  ctx.fill();
  roundRect(ctx, 21, 2, 9, 22, 4);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-16, 8);
  ctx.bezierCurveTo(-38, 16, -34, 36, -14, 44);
  ctx.quadraticCurveTo(0, 52, 14, 44);
  ctx.bezierCurveTo(34, 36, 38, 16, 16, 8);
  ctx.quadraticCurveTo(0, 16, -16, 8);
  ctx.closePath();
  paint(ctx, PAL.hair, INK, 4);

  ctx.fillStyle = PAL.blush;
  ctx.beginPath();
  ctx.ellipse(-18, 2, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(18, 2, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (face === 'laugh') {
    ctx.beginPath();
    ctx.ellipse(-9, 10, 10, 6, -0.15, 0, Math.PI * 2);
    ctx.ellipse(9, 10, 10, 6, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = PAL.hair;
    ctx.fill();
    laughMouth(ctx, 0, 24, 1.12);
    squint(ctx, -13, 4, 1.2);
    squint(ctx, 13, 4, 1.2);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 20, 9, 5.5, 0, 0, Math.PI * 2);
    paint(ctx, PAL.mouth, INK, 3);
    sleepyEye(ctx, -12, -8, 1);
    sleepyEye(ctx, 12, -8, 1);
  }

  ctx.beginPath();
  ctx.ellipse(0, 4, 4.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.skinShade;
  ctx.fill();
  ctx.fillStyle = 'rgba(110, 60, 50, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-2.6, 6, 1.3, 1, 0, 0, Math.PI * 2);
  ctx.ellipse(2.6, 6, 1.3, 1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-34, -16);
  ctx.quadraticCurveTo(-38, -46, 0, -54);
  ctx.quadraticCurveTo(38, -46, 34, -16);
  ctx.quadraticCurveTo(0, -8, -34, -16);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 4);

  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(0, -18);
  ctx.moveTo(-15, -46);
  ctx.lineTo(-16, -18);
  ctx.moveTo(15, -46);
  ctx.lineTo(16, -18);
  ctx.strokeStyle = 'rgba(120, 16, 20, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -52, 3.6, 0, Math.PI * 2);
  paint(ctx, PAL.capDeep, INK, 2);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(-10, -40, 10, 6, -0.6, 0, Math.PI * 2);
  ctx.fill();

  strokeZ(ctx, -8, -40, 16, 13, 4);

  ctx.beginPath();
  ctx.moveTo(-48, -22);
  ctx.quadraticCurveTo(0, -6, 48, -22);
  ctx.quadraticCurveTo(0, -18, -48, -22);
  ctx.closePath();
  paint(ctx, PAL.brimUnder, INK, 3.5);
  ctx.beginPath();
  ctx.moveTo(-46, -30);
  ctx.quadraticCurveTo(0, -14, 46, -30);
  ctx.quadraticCurveTo(0, -24, -46, -30);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3.5);
}

/** Front view. Origin at the chest. About 250px tall. */
export function drawFront(ctx: CanvasRenderingContext2D, frame: Frame): void {
  const key = frame === 'faceplant' || frame === 'sleepy' ? (frame === 'sleepy' ? 'sleepy' : 'mid') : frame;
  const pose = FRONT[key === 'sleepy' ? 'sleepy' : key];
  const face = frame === 'sleepy' ? 'sleepy' : 'laugh';

  frontLeg(ctx, -1, 4);
  frontLeg(ctx, 1, 4);

  roundRect(ctx, -42, -36, 84, 76, 20);
  paint(ctx, PAL.shirt, INK, 4.5);
  ctx.beginPath();
  ctx.ellipse(0, -30, 16, 10, 0, 0, Math.PI);
  ctx.fillStyle = PAL.shirtDeep;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.ellipse(-16, -8, 14, 22, 0.2, 0, Math.PI * 2);
  ctx.fill();

  roundRect(ctx, -40, 26, 80, 42, 14);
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

  strokeZ(ctx, -20, -6, 40, 30, 8);

  ctx.save();
  ctx.translate(0, -84);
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
  const shirt = shade ? '#C81F1F' : PAL.shirt;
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
  ctx.ellipse(-6, 6, 26, 24, 0, 0, Math.PI * 2);
  paint(ctx, PAL.hairDeep, INK, 3.5);

  ctx.beginPath();
  ctx.ellipse(-22, 4, 7, 9, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3);

  ctx.beginPath();
  ctx.ellipse(2, 2, 24, 25, 0, 0, Math.PI * 2);
  paint(ctx, PAL.skin, INK, 3.5);

  ctx.beginPath();
  ctx.ellipse(6, 14, 20, 14, 0.25, 0, Math.PI * 2);
  paint(ctx, PAL.hair, INK, 3);

  ctx.beginPath();
  ctx.moveTo(-18, -16);
  ctx.quadraticCurveTo(-14, -38, 6, -40);
  ctx.quadraticCurveTo(24, -36, 22, -16);
  ctx.quadraticCurveTo(2, -12, -18, -16);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3.5);
  ctx.beginPath();
  ctx.arc(2, -38, 2.6, 0, Math.PI * 2);
  paint(ctx, PAL.capDeep, INK, 2);
  strokeZ(ctx, -4, -32, 11, 8, 2.6);

  ctx.beginPath();
  ctx.moveTo(8, -18);
  ctx.quadraticCurveTo(30, -12, 42, -20);
  ctx.quadraticCurveTo(30, -8, 10, -12);
  ctx.closePath();
  paint(ctx, PAL.cap, INK, 3);
  ctx.beginPath();
  ctx.moveTo(10, -12);
  ctx.quadraticCurveTo(32, -4, 42, -14);
  ctx.quadraticCurveTo(28, -2, 10, -8);
  ctx.closePath();
  paint(ctx, PAL.brimUnder, INK, 2.5);

  if (face === 'laugh') {
    ctx.beginPath();
    ctx.ellipse(14, 10, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = PAL.hair;
    ctx.fill();
    laughMouth(ctx, 14, 16, 0.62);
    squint(ctx, 14, 0, 0.78);
    ctx.beginPath();
    ctx.ellipse(24, 4, 5, 4, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = PAL.skinShade;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(14, 14, 6, 4, 0.2, 0, Math.PI * 2);
    paint(ctx, PAL.mouth, INK, 2.5);
    sleepyEye(ctx, 14, -2, 0.75);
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
  strokeZ(ctx, -12, -8, 26, 20, 5.2);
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
  strokeZ(ctx, 4, -58, 26, 18, 5);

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
