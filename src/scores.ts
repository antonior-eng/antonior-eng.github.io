const NAME_KEY = "snooze-dash-name";
const ENTRY_KEY = "snooze-dash-entry";
const GAME = "snooze-dash";

export type BoardRow = {
  id: string;
  nickname: string;
  score: number;
  rank: number;
  mine: boolean;
};

export type Board = {
  today: BoardRow[];
  allTime: BoardRow[];
};

export type SubmitResult =
  | { ok: true; id: string; nickname: string }
  | { ok: false; offline: boolean; error: string };

function origin(): string {
  return (import.meta.env.VITE_SCORES_ORIGIN ?? "").replace(/\/$/, "");
}

function url(path: string): string {
  return `${origin()}${path}`;
}

export function savedNickname(): string {
  try {
    return (localStorage.getItem(NAME_KEY) ?? "").slice(0, 16);
  } catch {
    return "";
  }
}

export function rememberNickname(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name.slice(0, 16));
  } catch {
    /* private mode */
  }
}

export function savedEntry(): string {
  try {
    return localStorage.getItem(ENTRY_KEY) ?? "";
  } catch {
    return "";
  }
}

function rememberEntry(id: string): void {
  try {
    localStorage.setItem(ENTRY_KEY, id);
  } catch {
    /* private mode */
  }
}

let tokenPromise: Promise<string | null> | null = null;

export function beginScoreRun(): void {
  tokenPromise = fetch(url("/api/runs"), {
    method: "POST",
    credentials: "omit",
    headers: { "content-type": "application/json" },
    body: "{}",
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const body = (await res.json()) as { token?: unknown };
      return typeof body.token === "string" ? body.token : null;
    })
    .catch(() => null);
}

export async function loadBoard(): Promise<Board | null> {
  const entry = savedEntry();
  const params = new URLSearchParams({ game: GAME });
  if (entry) params.set("entry", entry);
  try {
    const res = await fetch(url(`/api/scores?${params}`), {
      credentials: "omit",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<Board>;
    if (!Array.isArray(body.today) || !Array.isArray(body.allTime)) return null;
    return { today: body.today, allTime: body.allTime };
  } catch {
    return null;
  }
}

export async function submitScore(nickname: string, score: number): Promise<SubmitResult> {
  const token = tokenPromise ? await tokenPromise : null;
  if (!token) return { ok: false, offline: true, error: "Leaderboard offline" };
  try {
    const res = await fetch(url(`/api/scores?game=${GAME}`), {
      method: "POST",
      credentials: "omit",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, nickname, score }),
    });
    const body = (await res.json().catch(() => null)) as {
      id?: unknown;
      nickname?: unknown;
      error?: unknown;
    } | null;
    if (!res.ok || !body || typeof body.id !== "string") {
      const offline = !res.ok && res.status >= 500;
      const error =
        !offline && body && typeof body.error === "string"
          ? body.error
          : "Leaderboard offline";
      return { ok: false, offline: offline || !body, error };
    }
    const clean = typeof body.nickname === "string" ? body.nickname : nickname;
    rememberNickname(clean);
    rememberEntry(body.id);
    return { ok: true, id: body.id, nickname: clean };
  } catch {
    return { ok: false, offline: true, error: "Leaderboard offline" };
  }
}
