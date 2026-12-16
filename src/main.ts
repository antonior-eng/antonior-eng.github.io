import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './style.css';
import { Sfx } from './audio';
import { Game } from './game';

const canvas = document.querySelector<HTMLCanvasElement>('#c')!;
const ctx = canvas.getContext('2d')!;
const safeEl = document.querySelector<HTMLElement>('#safe')!;
const startEl = document.querySelector<HTMLElement>('#start')!;
const hintEl = document.querySelector<HTMLElement>('#hint')!;
const overEl = document.querySelector<HTMLElement>('#over')!;
const scoreEl = document.querySelector<HTMLElement>('#over-score')!;
const bestEl = document.querySelector<HTMLElement>('#over-best')!;
const startBestEl = document.querySelector<HTMLElement>('#start-best')!;
const newBestEl = document.querySelector<HTMLElement>('#new-best')!;
const muteBtn = document.querySelector<HTMLButtonElement>('#mute')!;
const iconOn = document.querySelector<SVGElement>('#icon-on')!;
const iconOff = document.querySelector<SVGElement>('#icon-off')!;
const retryBtn = document.querySelector<HTMLButtonElement>('#retry')!;

function loadMuted(): boolean {
  try {
    return localStorage.getItem('snooze-dash-muted') === '1';
  } catch {
    return false;
  }
}

const sfx = new Sfx(loadMuted());
const game = new Game(sfx);

if (import.meta.env.DEV) {
  (window as unknown as { __snooze: Game }).__snooze = game;
}

{
  const q = new URLSearchParams(location.search);
  if (q.has('hero') || q.has('gallery')) document.body.classList.add('hero');
}

function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  game.resize(w, h, safeEl.getBoundingClientRect().height, dpr);
}

function paintMute(): void {
  const muted = sfx.muted;
  muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  iconOn.toggleAttribute('hidden', muted);
  iconOff.toggleAttribute('hidden', !muted);
}

function toggleMute(e?: Event): void {
  e?.preventDefault();
  e?.stopPropagation();
  sfx.unlock();
  sfx.setMuted(!sfx.muted);
  try {
    localStorage.setItem('snooze-dash-muted', sfx.muted ? '1' : '0');
  } catch {
    /* ignore */
  }
  paintMute();
}

function syncUi(): void {
  const ui = game.ui();
  const showStart = ui.mode === 'title';
  if (startEl.hidden === showStart) startEl.hidden = !showStart;
  const showHint = ui.mode === 'ready';
  if (hintEl.hidden === showHint) hintEl.hidden = !showHint;
  if (ui.showOver && overEl.hidden) overEl.hidden = false;
  if (!ui.showOver && !overEl.hidden) overEl.hidden = true;
  if (ui.showOver) {
    scoreEl.textContent = String(ui.score);
    bestEl.textContent = `Best ${ui.best}`;
    newBestEl.hidden = !ui.newBest;
  }
  if (ui.best > 0) {
    startBestEl.hidden = false;
    startBestEl.textContent = `Best ${ui.best}`;
  }
}

muteBtn.addEventListener('pointerdown', (e) => {
  toggleMute(e);
});

retryBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  game.retry();
});

startEl.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('#mute')) return;
  game.act();
});

canvas.addEventListener('pointerdown', (e) => {
  if (game.ui().mode === 'title') return;
  e.preventDefault();
  game.act();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (e.repeat) return;
    const ui = game.ui();
    if (ui.mode === 'over' && ui.showOver) game.retry();
    else game.act();
    return;
  }
  if (e.code === 'Enter') {
    const ui = game.ui();
    if (ui.mode === 'over' && ui.showOver) {
      e.preventDefault();
      game.retry();
    }
    return;
  }
  if (e.code === 'KeyM' && !e.repeat) toggleMute();
});

document.addEventListener(
  'touchmove',
  (e) => {
    if (e.cancelable) e.preventDefault();
  },
  { passive: false },
);

window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);

const STEP = 1000 / 60;
let acc = 0;
let last = performance.now();

function frame(now: number): void {
  let delta = now - last;
  last = now;
  if (delta > 80) delta = 80;
  acc += delta;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    game.beginStep();
    game.update(STEP / 1000);
    acc -= STEP;
    steps++;
  }
  game.render(ctx, acc / STEP);
  syncUi();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  last = performance.now();
  acc = 0;
});

paintMute();
resize();
syncUi();

void document.fonts
  .load('700 64px Fredoka')
  .catch(() => undefined)
  .finally(() => {
    requestAnimationFrame(frame);
  });
