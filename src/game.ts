import { Sfx } from './audio';
import { drawFaceplant, drawFront, drawSide, drawZee } from './character';
import {
  bedRects,
  drawObstacle,
  kindWidth,
  type StackKind,
} from './obstacles';
import type { Frame, Kind, Layout, LocalRect, Mode } from './types';
import { clamp, computeLayout, ellipseHitsRect, lerp, smoothstep } from './util';
import { drawWorld } from './world';

const BEST_KEY = 'snooze-dash-best';
const BAG: StackKind[] = [
  'pillow',
  'pillow',
  'pillow',
  'blanket',
  'blanket',
  'mug',
  'mug',
  'clock',
  'teddy',
  'lamp',
];

type Obstacle = {
  x: number;
  prevX: number;
  w: number;
  kind: Kind;
  bed: boolean;
  seed: number;
  gapTop: number;
  gapBot: number;
  passed: boolean;
  rects: LocalRect[];
};

type Particle = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'puff' | 'z' | 'fluff' | 'text';
  text?: string;
  scroll: boolean;
};

type Guy = {
  y: number;
  vy: number;
  angle: number;
  frame: Frame;
  flap: number;
  flapping: boolean;
  sinceFlap: number;
};

function loadBest(): number {
  try {
    const n = Number(localStorage.getItem(BEST_KEY) || 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function saveBest(n: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* private mode */
  }
}

export class Game {
  mode: Mode = 'title';
  score = 0;
  best = 0;
  newBest = false;
  showHit = false;
  heroShot = false;
  gallery = false;
  reduce: boolean;

  private sfx: Sfx;
  private layout: Layout;
  private cssW = 1280;
  private safeTop = 0;
  private guy: Guy;
  private camera = 0;
  private prevCam = 0;
  private prevY = 0;
  private prevAngle = 0;
  private titleCam = 0;
  private scrollVel = 0;
  private obstacles: Obstacle[] = [];
  private particles: Particle[] = [];
  private gapY = 300;
  private spawned = 0;
  private lastKind: StackKind | null = null;
  private milestone = 25;
  private bedsQueued = 0;
  private time = 0;
  private tumbleT = 0;
  private overT = 0;
  private shake = 0;
  private scorePop = 1;
  private zCool = 0;
  private sleepyCool = 0;

  constructor(sfx: Sfx) {
    this.sfx = sfx;
    this.best = loadBest();
    this.layout = computeLayout(1280, 720, 1);
    this.guy = {
      y: 320,
      vy: 0,
      angle: -0.15,
      frame: 'mid',
      flap: 0,
      flapping: false,
      sinceFlap: 9,
    };
    this.prevY = this.guy.y;
    this.reduce =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof location !== 'undefined') {
      const q = new URLSearchParams(location.search);
      this.showHit = q.has('hit');
      this.heroShot = q.has('hero');
      this.gallery = q.has('gallery');
    }
  }

  resize(cssW: number, cssH: number, safeTop: number, dpr: number): void {
    this.cssW = cssW;
    this.safeTop = safeTop;
    const next = computeLayout(cssW, cssH, dpr);
    const prev = this.layout;
    if (this.obstacles.length && prev.worldW > 0 && prev.worldH > 0) {
      const sx = next.worldW / prev.worldW;
      const sy = next.worldH / prev.worldH;
      this.camera *= sx;
      this.prevCam *= sx;
      this.guy.y *= sy;
      this.prevY *= sy;
      this.guy.vy *= sy;
      this.gapY *= sy;
      for (const o of this.obstacles) {
        o.x *= sx;
        o.prevX *= sx;
        o.w *= sx;
        o.gapTop *= sy;
        o.gapBot *= sy;
        for (const r of o.rects) {
          r.x *= sx;
          r.w *= sx;
          r.y *= sy;
          r.h *= sy;
        }
      }
      for (const p of this.particles) {
        p.x *= sx;
        p.y *= sy;
        p.prevX *= sx;
        p.prevY *= sy;
      }
    }
    this.layout = next;
  }

  act(): void {
    this.sfx.unlock();
    if (this.heroShot) return;
    if (this.mode === 'title') this.beginRun(true);
    else if (this.mode === 'ready') {
      this.mode = 'run';
      this.puff();
    } else if (this.mode === 'run') this.puff();
  }

  retry(): void {
    if (this.mode !== 'over' || this.overT < 0.62) return;
    this.sfx.unlock();
    this.beginReady();
  }

  beginStep(): void {
    this.prevY = this.guy.y;
    this.prevAngle = this.guy.angle;
    this.prevCam = this.camera;
    for (const o of this.obstacles) o.prevX = o.x;
    for (const p of this.particles) {
      p.prevX = p.x;
      p.prevY = p.y;
    }
  }

  update(dt: number): void {
    this.time += dt;
    if (this.shake > 0) this.shake *= Math.exp(-dt * 7);
    if (this.mode === 'title') {
      this.titleCam += 26 * dt;
      return;
    }
    if (this.mode === 'ready') {
      this.stepReady();
      this.stepParticles(dt);
      return;
    }
    if (this.mode === 'run') this.stepRun(dt);
    else if (this.mode === 'tumble') this.stepTumble(dt);
    else this.stepOver(dt);
    this.stepParticles(dt);
    this.scorePop += (1 - this.scorePop) * Math.min(1, dt * 9);
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    const L = this.layout;
    ctx.setTransform(L.dpr * L.scale, 0, 0, L.dpr * L.scale, 0, 0);
    ctx.clearRect(0, 0, L.worldW, L.worldH);
    if (this.heroShot) {
      this.renderHero(ctx);
      return;
    }
    if (this.gallery) {
      this.renderGallery(ctx);
      return;
    }

    ctx.save();
    if (this.shake > 0.4 && !this.reduce) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const cam = this.mode === 'title' ? this.titleCam : lerp(this.prevCam, this.camera, alpha);
    const night =
      this.mode === 'title' || this.mode === 'ready' ? 0 : clamp(this.score / 60, 0, 1);
    drawWorld(ctx, cam, L.worldW, L.worldH, L.floorY, night, this.time);

    if (this.mode !== 'title') {
      const gy = lerp(this.prevY, this.guy.y, alpha);
      const ang = lerp(this.prevAngle, this.guy.angle, alpha);
      for (const o of this.obstacles) {
        const sx = lerp(o.prevX, o.x, alpha) - cam;
        if (sx > L.worldW + 40 || sx + o.w < -40) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.ellipse(sx + o.w / 2, L.floorY + 4, o.w * 0.36, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        drawObstacle(ctx, o.kind, sx, o.w, o.gapTop, o.gapBot, L.floorY, o.seed, this.time, L.vs);
        if (this.showHit) {
          ctx.strokeStyle = '#7CFF6B';
          ctx.lineWidth = 2;
          for (const r of o.rects) ctx.strokeRect(sx + r.x, r.y, r.w, r.h);
        }
      }

      this.drawParts(ctx, alpha, true);

      const alt = clamp((L.floorY - gy) / (L.worldH * 0.45), 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(L.guyX, L.floorY - 4, lerp(28, 12, alt) * L.vs, 7 * L.vs, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(L.guyX, this.mode === 'over' ? L.floorY : gy + (this.mode === 'ready' ? Math.sin(this.time * 2.2) * 6 * L.vs : 0));
      if (this.mode === 'over') {
        const pop = Math.min(1, this.overT / 0.18);
        const sc = (150 * L.vs) / 180 * (0.86 + 0.14 * pop);
        ctx.scale(sc, sc);
        drawFaceplant(ctx, this.time);
      } else {
        ctx.rotate(ang);
        const sc = (96 * L.vs) / 200;
        ctx.scale(sc, sc);
        drawSide(ctx, this.guy.frame);
      }
      ctx.restore();

      if (this.showHit && this.mode !== 'over') {
        ctx.strokeStyle = '#7CFF6B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(L.guyX, gy, L.hitRx, L.hitRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      this.drawParts(ctx, alpha, false);

      const vg = ctx.createRadialGradient(
        L.worldW / 2,
        L.worldH / 2,
        Math.max(L.worldW, L.worldH) * 0.28,
        L.worldW / 2,
        L.worldH / 2,
        Math.max(L.worldW, L.worldH) * 0.72,
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(0,0,0,${0.18 + night * 0.22})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, L.worldW, L.worldH);
    } else {
      this.drawTitleGuy(ctx);
    }

    ctx.restore();
    this.drawHud(ctx);
  }

  ui() {
    return {
      mode: this.mode,
      score: this.score,
      best: this.best,
      showOver: this.mode === 'over' && this.overT > 0.62,
      newBest: this.newBest,
    };
  }

  debug() {
    const m = this.layout;
    return {
      mode: this.mode,
      score: this.score,
      best: this.best,
      newBest: this.newBest,
      showOver: this.mode === 'over' && this.overT > 0.62,
      y: this.guy.y,
      vy: this.guy.vy,
      frame: this.guy.frame,
      floorY: m.floorY,
      ceilY: m.ceilY,
      worldW: m.worldW,
      worldH: m.worldH,
      guyX: m.guyX,
      hitRx: m.hitRx,
      hitRy: m.hitRy,
      obstacles: this.obstacles.map((o) => ({
        x: o.x - this.camera,
        w: o.w,
        gapTop: o.gapTop,
        gapBot: o.gapBot,
        passed: o.passed,
        bed: o.bed,
        kind: o.kind,
      })),
    };
  }

  private renderHero(ctx: CanvasRenderingContext2D): void {
    const L = this.layout;
    ctx.fillStyle = '#C9C3BC';
    ctx.fillRect(0, 0, L.worldW, L.worldH);
    ctx.save();
    ctx.translate(L.worldW / 2, L.worldH * 0.56);
    ctx.fillStyle = 'rgba(40, 30, 28, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 124, 78, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    const s = (Math.min(L.worldW, L.worldH) * 0.62) / 250;
    ctx.scale(s, s);
    drawFront(ctx, 'mid');
    ctx.restore();
  }

  private renderGallery(ctx: CanvasRenderingContext2D): void {
    const L = this.layout;
    drawWorld(ctx, 40, L.worldW, L.worldH, L.floorY, 0.15, 1);
    const kinds: Kind[] = ['pillow', 'blanket', 'mug', 'clock', 'teddy', 'lamp', 'bed'];
    kinds.forEach((kind, i) => {
      const x = 24 + i * 160;
      drawObstacle(ctx, kind, x, 130, 210, 470, L.floorY, 1000 + i * 17, 1.2, L.vs);
    });
    const frames: Frame[] = ['up', 'mid', 'down'];
    frames.forEach((frame, i) => {
      ctx.save();
      ctx.translate(220 + i * 240, 350);
      ctx.scale(0.62, 0.62);
      drawSide(ctx, frame);
      ctx.restore();
    });
    ctx.save();
    ctx.translate(980, L.floorY);
    ctx.scale(0.72, 0.72);
    drawFaceplant(ctx, 1.4);
    ctx.restore();
  }

  private drawTitleGuy(ctx: CanvasRenderingContext2D): void {
    const L = this.layout;
    const bob = Math.sin(this.time * 2.1) * 8;
    ctx.save();
    ctx.translate(L.worldW / 2, L.worldH * 0.52 + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 124, 70, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const target = Math.min(L.worldH * 0.4, L.worldW * 0.7);
    ctx.scale(target / 270, target / 270);
    drawFront(ctx, this.titleFrame());
    ctx.restore();
  }

  private titleFrame(): Frame {
    const c = (this.time + 0.45) % 3.6;
    if (c < 0.08) return 'up';
    if (c < 0.16) return 'mid';
    if (c < 0.26) return 'down';
    if (c > 2.9) return 'sleepy';
    return 'mid';
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    if (this.mode === 'title' || this.heroShot) return;
    if (this.mode === 'over' && this.overT > 0.62) return;
    const L = this.layout;
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    const text = String(this.score);
    const size = Math.min(68, this.cssW * 0.16);
    ctx.save();
    ctx.translate(this.cssW / 2, this.safeTop + size * 0.72 + 8);
    ctx.scale(this.scorePop, this.scorePop);
    ctx.font = `700 ${size}px Fredoka, "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1A1230';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = '#F7F1E5';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  private drawParts(ctx: CanvasRenderingContext2D, alpha: number, behind: boolean): void {
    for (const p of this.particles) {
      const back = p.kind === 'puff' || p.kind === 'fluff';
      if (back !== behind) continue;
      const x = lerp(p.prevX, p.x, alpha);
      const y = lerp(p.prevY, p.y, alpha);
      const a = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'text' && p.text) {
        ctx.font = `700 ${p.size}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1A1230';
        ctx.strokeText(p.text, x, y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, x, y);
      } else if (p.kind === 'z') {
        drawZee(ctx, x, y, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private beginRun(withPuff: boolean): void {
    this.resetSim();
    this.mode = 'run';
    if (withPuff) this.puff();
  }

  private beginReady(): void {
    this.resetSim();
    this.mode = 'ready';
  }

  private resetSim(): void {
    const m = this.layout;
    this.score = 0;
    this.newBest = false;
    this.scorePop = 1;
    this.camera = 0;
    this.prevCam = 0;
    this.scrollVel = 0;
    this.obstacles = [];
    this.particles = [];
    this.spawned = 0;
    this.milestone = 25;
    this.bedsQueued = 0;
    this.lastKind = null;
    this.tumbleT = 0;
    this.overT = 0;
    this.shake = 0;
    this.guy.y = m.ceilY + (m.floorY - m.ceilY) * 0.42;
    this.guy.vy = 0;
    this.guy.angle = -0.2;
    this.guy.frame = 'mid';
    this.guy.flapping = false;
    this.guy.flap = 0;
    this.guy.sinceFlap = 0;
    this.prevY = this.guy.y;
    this.prevAngle = this.guy.angle;
    this.gapY = this.guy.y;
    this.spawnAhead();
  }

  private puff(): void {
    if (this.mode !== 'run') return;
    this.guy.vy = -this.layout.puffSpeed;
    this.guy.flapping = true;
    this.guy.flap = 0;
    this.guy.frame = 'up';
    this.guy.sinceFlap = 0;
    this.guy.angle = Math.min(this.guy.angle, -0.32);
    this.sfx.puff();
    this.spawnPuff();
  }

  private stepReady(): void {
    const c = this.time % 2.6;
    if (c < 0.07) this.guy.frame = 'up';
    else if (c < 0.14) this.guy.frame = 'mid';
    else if (c < 0.22) this.guy.frame = 'down';
    else if (c > 2.05) this.guy.frame = 'sleepy';
    else this.guy.frame = 'mid';
  }

  private stepRun(dt: number): void {
    const m = this.layout;
    const diff = this.difficulty();
    this.scrollVel = diff.speed * m.hs;
    this.camera += this.scrollVel * dt;
    this.guy.vy = Math.min(m.maxFall, this.guy.vy + m.gravity * dt);
    this.guy.y += this.guy.vy * dt;
    const top = m.ceilY + m.hitRy;
    if (this.guy.y < top) {
      this.guy.y = top;
      if (this.guy.vy < 0) this.guy.vy = 0;
    }
    const target = clamp(this.guy.vy / (700 * m.vs), -0.45, 1.05);
    this.guy.angle += (target - this.guy.angle) * Math.min(1, dt * 9);
    this.stepFlap(dt);

    if (this.guy.y + m.hitRy >= m.floorY) {
      this.guy.y = m.floorY - m.hitRy;
      this.die();
      return;
    }

    const gx = this.camera + m.guyX;
    for (const o of this.obstacles) {
      if (gx > o.x - 90 && gx < o.x + o.w + 90 && this.hits(gx, o)) {
        this.die();
        return;
      }
    }
    for (const o of this.obstacles) {
      if (!o.passed && gx > o.x + o.w + m.hitRx * 0.2) {
        o.passed = true;
        this.award(o);
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > this.camera - 160);
    this.spawnAhead();

    if (this.guy.frame === 'sleepy') {
      this.sleepyCool -= dt;
      if (this.sleepyCool <= 0) {
        this.sleepyCool = 0.48;
        this.spawnZ(m.guyX + 26 * m.vs, this.guy.y - 48 * m.vs, 16 * m.vs, '#F7F1E5', false);
      }
    }
  }

  private stepTumble(dt: number): void {
    this.tumbleT += dt;
    const m = this.layout;
    this.scrollVel *= Math.exp(-dt * 2.4);
    this.camera += this.scrollVel * dt;
    this.guy.vy = Math.min(m.maxFall, this.guy.vy + m.gravity * dt);
    this.guy.y += this.guy.vy * dt;
    this.guy.angle += (1.2 - this.guy.angle) * Math.min(1, dt * 6);
    this.guy.frame = 'down';
    if (this.guy.y + m.hitRy >= m.floorY - 2 || this.tumbleT > 1.45) this.land();
  }

  private stepOver(dt: number): void {
    this.overT += dt;
    this.zCool -= dt;
    if (this.zCool <= 0) {
      this.zCool = 0.55;
      const m = this.layout;
      this.spawnZ(m.guyX + 46 * m.vs, m.floorY - 86 * m.vs, 18 * m.vs, '#F6E7C1', false);
    }
  }

  private stepFlap(dt: number): void {
    this.guy.sinceFlap += dt;
    if (this.guy.flapping) {
      this.guy.flap += dt;
      const frames: Frame[] = ['up', 'mid', 'down'];
      const i = Math.floor(this.guy.flap / 0.065);
      if (i >= frames.length) {
        this.guy.flapping = false;
        this.guy.frame = 'mid';
      } else this.guy.frame = frames[i];
    } else if (this.guy.sinceFlap > 0.58 && Math.abs(this.guy.vy) < 150 * this.layout.vs) {
      this.guy.frame = 'sleepy';
    } else this.guy.frame = 'mid';
  }

  private die(): void {
    if (this.mode !== 'run') return;
    this.mode = 'tumble';
    this.tumbleT = 0;
    this.scrollVel = 0;
    this.shake = this.reduce ? 0 : 8;
    this.spawnFluff(this.layout.guyX, this.guy.y, 8);
  }

  private land(): void {
    const m = this.layout;
    this.guy.y = m.floorY - 6;
    this.guy.vy = 0;
    this.guy.frame = 'faceplant';
    this.mode = 'over';
    this.overT = 0;
    this.scrollVel = 0;
    this.newBest = this.score > this.best;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.best);
    }
    this.sfx.snore();
    this.spawnFluff(m.guyX, m.floorY - 16, 14);
    for (let i = 0; i < 4; i++) {
      this.spawnZ(m.guyX + 20 + i * 12, m.floorY - 70 - i * 10, 14 + i * 4, '#F7F1E5', false);
    }
  }

  private difficulty() {
    const t = smoothstep(clamp(this.score / 48, 0, 1));
    const intro = clamp(this.score / 5, 0, 1);
    return {
      speed: lerp(172, 255, t) * lerp(0.88, 1, intro),
      gap: lerp(236, 178, t) + lerp(34, 0, intro),
      air: lerp(250, 190, t),
    };
  }

  private spawnAhead(): void {
    const m = this.layout;
    let guard = 0;
    while (guard++ < 6) {
      const last = this.obstacles[this.obstacles.length - 1];
      const diff = this.difficulty();
      const air = diff.air * m.hs;
      const limit = this.camera + m.worldW + air;
      if (last && last.x > limit) break;
      const x = last
        ? last.x + last.w + air
        : this.camera + m.guyX + Math.max(280 * m.hs, m.worldW * 0.48);
      this.spawnAt(x);
    }
  }

  private spawnAt(x: number): void {
    const m = this.layout;
    const bed = this.bedsQueued > 0;
    if (bed) this.bedsQueued -= 1;
    const seed = (Math.random() * 1e9) | 0;
    if (bed) {
      const w = 250 * clamp(m.hs, 0.88, 1.15);
      const bedH = 168 * m.vs;
      const gapBot = m.floorY - bedH;
      const rects = bedRects(w, gapBot, m.floorY, m.vs);
      this.obstacles.push({
        x,
        prevX: x,
        w,
        kind: 'bed',
        bed: true,
        seed,
        gapTop: 0,
        gapBot,
        passed: false,
        rects,
      });
      return;
    }
    const kind = this.pickKind();
    const w = kindWidth(kind) * clamp(m.vs, 1, 1.18) * clamp(m.hs, 0.94, 1.08);
    const diff = this.difficulty();
    let gapH = diff.gap * m.vs;
    if (this.spawned === 0) gapH *= 1.12;
    const gapY = this.nextGapY(gapH);
    const gapTop = gapY - gapH / 2;
    const gapBot = gapY + gapH / 2;
    const inset = 7;
    const rects: LocalRect[] = [
      { x: inset, y: -500, w: w - inset * 2, h: gapTop - 4 - -500 },
      { x: inset, y: gapBot + 4, w: w - inset * 2, h: m.floorY + 40 - (gapBot + 4) },
    ];
    this.obstacles.push({
      x,
      prevX: x,
      w,
      kind,
      bed: false,
      seed,
      gapTop,
      gapBot,
      passed: false,
      rects,
    });
  }

  private nextGapY(gapH: number): number {
    const m = this.layout;
    if (this.spawned === 0) {
      this.spawned += 1;
      this.gapY = this.guy.y;
      return this.gapY;
    }
    const min = m.ceilY + 24 * m.vs + gapH / 2;
    const max = m.floorY - 28 * m.vs - gapH / 2;
    const delta = (Math.random() * 2 - 1) * Math.min(gapH * 0.45, 130 * m.vs);
    this.gapY = clamp(this.gapY + delta, min, max);
    this.spawned += 1;
    return this.gapY;
  }

  private pickKind(): StackKind {
    let kind = BAG[Math.floor(Math.random() * BAG.length)];
    if (kind === this.lastKind) kind = BAG[Math.floor(Math.random() * BAG.length)];
    this.lastKind = kind;
    return kind;
  }

  private hits(gx: number, o: Obstacle): boolean {
    const m = this.layout;
    for (const r of o.rects) {
      if (ellipseHitsRect(gx, this.guy.y, m.hitRx, m.hitRy, o.x + r.x, r.y, r.w, r.h)) return true;
    }
    return false;
  }

  private award(o: Obstacle): void {
    if (o.bed) {
      this.addScore(1);
      this.addScore(2);
      this.sfx.bonus();
      this.floater('zzz', '#F6E7C1', 34);
      for (let i = 0; i < 5; i++) {
        this.spawnZ(this.layout.guyX + 10 + i * 8, this.guy.y - 20 - i * 8, 14 + i * 3, '#F6E7C1', true);
      }
    } else {
      this.addScore(1);
      this.sfx.point();
      this.floater('+1', '#F7F1E5', 28);
    }
    this.scorePop = 1.32;
  }

  private addScore(n: number): void {
    this.score += n;
    while (this.score >= this.milestone) {
      this.bedsQueued += 1;
      this.milestone += 25;
    }
  }

  private stepParticles(dt: number): void {
    const scroll = this.scrollVel;
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.scroll) p.x -= scroll * dt;
      if (p.kind === 'puff' || p.kind === 'fluff') p.vy += 40 * dt;
    }
    if (this.particles.length > 80) {
      this.particles = this.particles.filter((p) => p.life > 0).slice(-80);
    } else {
      this.particles = this.particles.filter((p) => p.life > 0);
    }
  }

  private spawnPuff(): void {
    const m = this.layout;
    for (let i = 0; i < 6; i++) {
      this.burst({
        x: m.guyX - 8,
        y: this.guy.y + 16 * m.vs,
        vx: -30 - Math.random() * 70,
        vy: 30 + Math.random() * 90,
        life: 0.32 + Math.random() * 0.12,
        size: (7 + Math.random() * 8) * m.vs,
        color: 'rgba(255,255,255,0.8)',
        kind: 'puff',
        scroll: true,
      });
    }
  }

  private spawnFluff(x: number, y: number, n: number): void {
    const colors = ['#F4E4D4', '#E3CFF5', '#F6C3D0', '#F7F1E5'];
    for (let i = 0; i < n; i++) {
      this.burst({
        x,
        y,
        vx: (Math.random() - 0.5) * 180,
        vy: -40 - Math.random() * 140,
        life: 0.45 + Math.random() * 0.25,
        size: 4 + Math.random() * 6,
        color: colors[i % colors.length],
        kind: 'fluff',
        scroll: true,
      });
    }
  }

  private spawnZ(x: number, y: number, size: number, color: string, scroll: boolean): void {
    this.burst({
      x,
      y,
      vx: 8 + Math.random() * 16,
      vy: -28 - Math.random() * 20,
      life: 0.9,
      size,
      color,
      kind: 'z',
      scroll,
    });
  }

  private floater(text: string, color: string, size: number): void {
    this.burst({
      x: this.layout.guyX + 52 * this.layout.vs,
      y: this.guy.y - 46 * this.layout.vs,
      vx: 16,
      vy: -46,
      life: 0.75,
      size: size * this.layout.vs,
      color,
      kind: 'text',
      text,
      scroll: false,
    });
  }

  private burst(p: Omit<Particle, 'max' | 'prevX' | 'prevY'>): void {
    this.particles.push({ ...p, max: p.life, prevX: p.x, prevY: p.y });
  }
}
