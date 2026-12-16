import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './style.css';
import { Sfx } from './audio';
import { Game } from './game';
import {
  beginScoreRun,
  loadBoard,
  rememberNickname,
  savedNickname,
  submitScore,
  type Board,
  type BoardRow,
} from './scores';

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
const boardForm = document.querySelector<HTMLFormElement>('#board-form')!;
const nickInput = document.querySelector<HTMLInputElement>('#nick')!;
const boardSubmit = document.querySelector<HTMLButtonElement>('#board-submit')!;
const boardMsg = document.querySelector<HTMLElement>('#board-msg')!;
const startOffline = document.querySelector<HTMLElement>('#start-offline')!;
const overOffline = document.querySelector<HTMLElement>('#over-offline')!;
const openBoardBtn = document.querySelector<HTMLButtonElement>('#open-board')!;
const openBoardOverBtn = document.querySelector<HTMLButtonElement>('#open-board-over')!;
const boardEl = document.querySelector<HTMLElement>('#board')!;
const boardClose = document.querySelector<HTMLButtonElement>('#board-close')!;
const boardToday = document.querySelector<HTMLOListElement>('#board-today')!;
const boardAll = document.querySelector<HTMLOListElement>('#board-all')!;
const boardPanelOffline = document.querySelector<HTMLElement>('#board-panel-offline')!;
const tabToday = document.querySelector<HTMLButtonElement>('#tab-today')!;
const tabAll = document.querySelector<HTMLButtonElement>('#tab-all')!;
const boardMore = document.querySelector<HTMLButtonElement>('#board-more')!;
const boardZone = document.querySelector<HTMLElement>('#board-zone')!;

let posted = false;
let offline = false;
let prevMode = 'title';
let boardTab: 'today' | 'all' = 'today';
let boardExpanded = false;
let latestBoard: Board | null = null;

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

function paintRows(list: HTMLOListElement, rows: BoardRow[]): void {
  list.replaceChildren();
  if (rows.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No scores yet.';
    list.append(li);
    return;
  }
  for (const row of rows) {
    const li = document.createElement('li');
    if (row.mine) li.className = 'mine';
    const rank = document.createElement('span');
    rank.textContent = String(row.rank);
    const name = document.createElement('span');
    name.textContent = row.nickname;
    const score = document.createElement('span');
    score.textContent = String(row.score);
    li.append(rank, name, score);
    list.append(li);
  }
}

function shownRows(rows: BoardRow[]): BoardRow[] {
  const limit = boardExpanded ? 10 : 5;
  const top = rows.filter((row) => row.rank <= limit);
  const mine = rows.find((row) => row.mine && row.rank > limit);
  return mine ? [...top, mine] : top;
}

function applyBoardChrome(): void {
  const todayOn = boardTab === 'today';
  tabToday.setAttribute('aria-selected', todayOn ? 'true' : 'false');
  tabAll.setAttribute('aria-selected', todayOn ? 'false' : 'true');
  boardToday.hidden = !todayOn;
  boardAll.hidden = todayOn;
  boardZone.hidden = !todayOn;
  const active = latestBoard ? (todayOn ? latestBoard.today : latestBoard.allTime) : [];
  const hasMore = active.some((row) => row.rank > 5);
  boardMore.hidden = !latestBoard || !hasMore;
  boardMore.textContent = boardExpanded ? 'Show top 5' : 'Show top 10';
  boardMore.setAttribute('aria-expanded', boardExpanded ? 'true' : 'false');
}

function paintBoard(board: Board | null): void {
  const down = board === null;
  offline = down;
  latestBoard = board;
  startOffline.hidden = !down;
  overOffline.hidden = !down;
  boardPanelOffline.hidden = !down;
  if (!board) {
    boardToday.replaceChildren();
    boardAll.replaceChildren();
    applyBoardChrome();
    return;
  }
  paintRows(boardToday, shownRows(board.today));
  paintRows(boardAll, shownRows(board.allTime));
  applyBoardChrome();
}

async function openBoard(): Promise<void> {
  boardTab = 'today';
  boardExpanded = false;
  boardEl.hidden = false;
  applyBoardChrome();
  boardClose.focus();
  paintBoard(await loadBoard());
}

function closeBoard(): void {
  boardEl.hidden = true;
}

function syncUi(): void {
  const ui = game.ui();
  if (ui.mode === 'run' && prevMode !== 'run' && !document.body.classList.contains('hero')) {
    beginScoreRun();
    posted = false;
    boardSubmit.hidden = false;
    nickInput.disabled = false;
    boardMsg.textContent = '';
    nickInput.value = savedNickname();
  }
  prevMode = ui.mode;
  if (ui.mode === 'run' && !boardEl.hidden) closeBoard();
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
    const offer = ui.score > 0;
    if (boardForm.hidden === offer) boardForm.hidden = !offer;
  } else if (!boardForm.hidden) {
    boardForm.hidden = true;
  }
  startOffline.hidden = !offline;
  overOffline.hidden = !offline || !ui.showOver;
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
  closeBoard();
  game.retry();
});

function stopStart(e: Event): void {
  e.preventDefault();
  e.stopPropagation();
}

openBoardBtn.addEventListener('pointerdown', (e) => {
  stopStart(e);
  void openBoard();
});

openBoardOverBtn.addEventListener('pointerdown', (e) => {
  stopStart(e);
  void openBoard();
});

boardClose.addEventListener('pointerdown', (e) => {
  stopStart(e);
  closeBoard();
});

function pickTab(tab: 'today' | 'all', e: Event): void {
  stopStart(e);
  boardTab = tab;
  if (latestBoard) {
    paintRows(boardToday, shownRows(latestBoard.today));
    paintRows(boardAll, shownRows(latestBoard.allTime));
  }
  applyBoardChrome();
}

tabToday.addEventListener('pointerdown', (e) => {
  pickTab('today', e);
});

tabAll.addEventListener('pointerdown', (e) => {
  pickTab('all', e);
});

boardMore.addEventListener('pointerdown', (e) => {
  stopStart(e);
  boardExpanded = !boardExpanded;
  if (latestBoard) {
    paintRows(boardToday, shownRows(latestBoard.today));
    paintRows(boardAll, shownRows(latestBoard.allTime));
  }
  applyBoardChrome();
});

boardEl.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  if (e.target === boardEl) closeBoard();
});

nickInput.addEventListener('input', () => {
  rememberNickname(nickInput.value);
});

boardForm.addEventListener('submit', (e) => {
  e.preventDefault();
  e.stopPropagation();
  const ui = game.ui();
  if (posted || ui.score <= 0) return;
  boardSubmit.disabled = true;
  boardMsg.textContent = '';
  void submitScore(nickInput.value, ui.score).then((result) => {
    boardSubmit.disabled = false;
    if (!result.ok) {
      offline = result.offline;
      boardMsg.textContent = result.error;
      return;
    }
    posted = true;
    offline = false;
    nickInput.value = result.nickname;
    nickInput.disabled = true;
    boardSubmit.hidden = true;
    boardMsg.textContent = "You're on the board.";
    void openBoard();
  });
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
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  if (e.code === 'Escape' && !boardEl.hidden) {
    e.preventDefault();
    closeBoard();
    return;
  }
  if (!boardEl.hidden && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter')) {
    if (!typing) e.preventDefault();
    return;
  }
  if (typing) return;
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
    if ((e.target as HTMLElement | null)?.closest('#board, input')) return;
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
