import { mixColor, mod } from './util';

function sky(night: number): { top: string; bot: string } {
  return {
    top: mixColor('#243868', '#070b16', night),
    bot: mixColor('#1A2858', '#05070f', night),
  };
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  cam: number,
  W: number,
  H: number,
  floorY: number,
  night: number,
  time: number,
): void {
  const wallTop = mixColor('#3E4E7C', '#151A2E', night);
  const wallBot = mixColor('#2C3A64', '#0C101C', night);
  const g = ctx.createLinearGradient(0, 0, 0, floorY);
  g.addColorStop(0, wallTop);
  g.addColorStop(1, wallBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  drawLights(ctx, cam * 0.08, W, time, night);
  drawWindows(ctx, cam * 0.18, W, floorY, night, time);
  drawFrames(ctx, cam * 0.3, W, floorY);
  drawBaseboard(ctx, W, floorY, night);
  drawDressers(ctx, cam * 0.48, W, floorY, night);
  drawFloor(ctx, cam, W, H, floorY, night);

  ctx.fillStyle = `rgba(5, 8, 16, ${night * 0.28})`;
  ctx.fillRect(0, 0, W, floorY);
  ctx.fillStyle = `rgba(5, 8, 16, ${night * 0.16})`;
  ctx.fillRect(0, floorY, W, H - floorY);

  for (let i = 0; i < 12; i++) {
    const px = mod(i * 137 - cam * 0.25 + 40, W);
    const py = 70 + ((i * 89) % Math.max(40, floorY - 120));
    const tw = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 0.7 + i));
    ctx.fillStyle = `rgba(255, 244, 220, ${tw * (0.18 + night * 0.2)})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLights(
  ctx: CanvasRenderingContext2D,
  cam: number,
  W: number,
  time: number,
  night: number,
): void {
  ctx.strokeStyle = 'rgba(80, 60, 40, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const y0 = 36;
  ctx.moveTo(-20, y0);
  for (let x = -20; x <= W + 20; x += 16) {
    const y = y0 + Math.sin((x + cam) * 0.03) * 6;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  const step = 42;
  const start = Math.floor(cam / step) - 1;
  const count = Math.ceil(W / step) + 3;
  for (let i = start; i < start + count; i++) {
    const x = i * step - mod(cam, step);
    const y = y0 + Math.sin((x + cam) * 0.03) * 6;
    const glow = 0.18 + night * 0.22 + 0.06 * Math.sin(time * 2 + i);
    ctx.fillStyle = `rgba(255, 196, 120, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE3B0';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWindows(
  ctx: CanvasRenderingContext2D,
  cam: number,
  W: number,
  floorY: number,
  night: number,
  time: number,
): void {
  const period = 760;
  const start = Math.floor(cam / period) - 1;
  const end = start + Math.ceil(W / period) + 3;
  for (let i = start; i <= end; i++) {
    const x = i * period - mod(cam, period) + 36;
    if (x > W + 40 || x < -340) continue;
    drawWindow(ctx, x, 78, 280, Math.min(320, floorY - 160), night, time, i);
  }
}

function drawWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  night: number,
  time: number,
  index: number,
): void {
  const { top, bot } = sky(night);
  ctx.save();
  roundHole(ctx, x + 16, y + 16, w - 32, h - 28, 8);
  ctx.clip();
  const sg = ctx.createLinearGradient(0, y, 0, y + h);
  sg.addColorStop(0, top);
  sg.addColorStop(1, bot);
  ctx.fillStyle = sg;
  ctx.fillRect(x, y, w, h);

  const rng = stars(index);
  for (let s = 0; s < 18; s++) {
    const sx = x + 24 + rng() * (w - 48);
    const sy = y + 20 + rng() * (h * 0.72);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + index * 3 + s));
    ctx.globalAlpha = tw * (0.45 + night * 0.55);
    ctx.fillStyle = '#FFF8E8';
    ctx.beginPath();
    ctx.arc(sx, sy, rng() > 0.8 ? 1.8 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const mx = x + w * 0.62;
  const my = y + h * 0.3 - night * 10;
  ctx.fillStyle = `rgba(246, 231, 193, ${0.16 + night * 0.2})`;
  ctx.beginPath();
  ctx.arc(mx, my, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F6E7C1';
  ctx.beginPath();
  ctx.arc(mx, my, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 170, 120, 0.55)';
  ctx.beginPath();
  ctx.arc(mx - 7, my - 3, 4, 0, Math.PI * 2);
  ctx.arc(mx + 6, my + 5, 3, 0, Math.PI * 2);
  ctx.arc(mx + 1, my - 8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  traceRound(ctx, x, y, w, h, 10);
  traceRound(ctx, x + 12, y + 12, w - 24, h - 24, 6);
  ctx.fillStyle = '#D9CBB4';
  ctx.fill('evenodd');

  ctx.strokeStyle = '#CDBFA8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 14);
  ctx.lineTo(x + w / 2, y + h - 16);
  ctx.moveTo(x + 14, y + h * 0.48);
  ctx.lineTo(x + w - 14, y + h * 0.48);
  ctx.stroke();

  ctx.fillStyle = '#2A3A68';
  roundRectPath(ctx, x - 6, y + 8, 28, h - 20, 8);
  ctx.fill();
  roundRectPath(ctx, x + w - 22, y + 8, 28, h - 20, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + 2, y + 16, 6, h - 40);

  ctx.fillStyle = '#CDB89A';
  ctx.fillRect(x - 8, y + h - 8, w + 16, 14);
}

function roundHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  traceRound(ctx, x, y, w, h, r);
}

function traceRound(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function stars(seed: number): () => number {
  let a = (seed * 9973 + 12345) >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function drawFrames(ctx: CanvasRenderingContext2D, cam: number, W: number, floorY: number): void {
  const period = 540;
  const start = Math.floor(cam / period) - 1;
  const end = start + Math.ceil(W / period) + 3;
  for (let i = start; i <= end; i++) {
    const x = i * period - mod(cam, period) + 300;
    if (x > W + 20 || x < -140) continue;
    const y = Math.min(120, floorY * 0.18);
    ctx.fillStyle = '#C6A57A';
    ctx.fillRect(x, y, 92, 70);
    ctx.fillStyle = '#1C2744';
    ctx.fillRect(x + 7, y + 7, 78, 56);
    ctx.fillStyle = '#F6E7C1';
    ctx.beginPath();
    ctx.arc(x + 58, y + 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3E5A48';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 52);
    ctx.lineTo(x + 36, y + 34);
    ctx.lineTo(x + 52, y + 52);
    ctx.fill();
    ctx.fillStyle = '#2E4A3C';
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 52);
    ctx.lineTo(x + 66, y + 30);
    ctx.lineTo(x + 78, y + 52);
    ctx.fill();
  }
}

function drawBaseboard(
  ctx: CanvasRenderingContext2D,
  W: number,
  floorY: number,
  night: number,
): void {
  ctx.fillStyle = mixColor('#E4D9C8', '#8A8174', night * 0.45);
  ctx.fillRect(0, floorY - 12, W, 14);
}

function drawDressers(
  ctx: CanvasRenderingContext2D,
  cam: number,
  W: number,
  floorY: number,
  night: number,
): void {
  const period = 880;
  const start = Math.floor(cam / period) - 1;
  const end = start + Math.ceil(W / period) + 3;
  const body = mixColor('#7A5338', '#4A301F', night * 0.35);
  for (let i = start; i <= end; i++) {
    const x = i * period - mod(cam, period) + 80;
    if (x > W + 20 || x < -220) continue;
    const h = 118;
    const y = floorY - h;
    ctx.fillStyle = body;
    roundRectPath(ctx, x, y, 190, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 20, 10, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let d = 0; d < 3; d++) {
      const dy = y + 10 + d * 34;
      ctx.strokeStyle = 'rgba(255, 230, 200, 0.18)';
      ctx.strokeRect(x + 10, dy, 170, 28);
      ctx.fillStyle = '#E6C36A';
      ctx.beginPath();
      ctx.arc(x + 95, dy + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6E8F62';
    ctx.beginPath();
    ctx.ellipse(x + 36, y - 16, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C46A45';
    roundRectPath(ctx, x + 28, y - 8, 16, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#F4EFE4';
    roundRectPath(ctx, x + 120, y - 22, 36, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#D7C3A4';
    ctx.fillRect(x + 124, y - 18, 28, 4);
    ctx.fillStyle = '#EFE8DC';
    roundRectPath(ctx, x + 78, y - 16, 14, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#6B442E';
    ctx.fillRect(x + 81, y - 12, 8, 8);
  }
}

function drawFloor(
  ctx: CanvasRenderingContext2D,
  cam: number,
  W: number,
  H: number,
  floorY: number,
  night: number,
): void {
  const plankH = 16;
  for (let y = floorY, row = 0; y < H; y += plankH, row++) {
    ctx.fillStyle = mixColor(row % 2 ? '#5C4032' : '#4E362A', '#2A1C16', night * 0.4);
    ctx.fillRect(0, y, W, plankH - 1);
  }
  ctx.strokeStyle = 'rgba(20, 10, 8, 0.28)';
  ctx.lineWidth = 2;
  const gap = 120;
  const off = mod(cam, gap);
  for (let x = -off; x < W; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  const rugY = floorY + 22;
  const rugH = Math.min(26, H - rugY);
  if (rugH > 4) {
    ctx.fillStyle = mixColor('#3A4C86', '#1E2748', night * 0.35);
    ctx.fillRect(0, rugY, W, rugH);
    ctx.fillStyle = 'rgba(247, 241, 229, 0.18)';
    const d = 22;
    const roff = mod(cam * 0.5, d);
    for (let x = -roff; x < W + d; x += d) {
      ctx.beginPath();
      ctx.moveTo(x, rugY + rugH / 2);
      ctx.lineTo(x + d / 2, rugY + 3);
      ctx.lineTo(x + d, rugY + rugH / 2);
      ctx.lineTo(x + d / 2, rugY + rugH - 3);
      ctx.closePath();
      ctx.fill();
    }
  }
}
