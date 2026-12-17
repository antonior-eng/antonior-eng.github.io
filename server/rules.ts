// A bed is the fastest legal point source, about 1.8 points a second on a wide
// screen. 4 points a second plus a few extra covers that, frame timing, and the
// moment the run token is still in flight. 99999 in one second does not.
export const HARD_CAP = 400;
export const MAX_RUN_SEC = 20 * 60;
const POINTS_PER_SEC = 4;
const SLACK_POINTS = 8;
const CLOCK_SLACK_SEC = 3;

const WORDS = new Set([
  "fuck",
  "fuk",
  "shit",
  "shyt",
  "bitch",
  "cunt",
  "dick",
  "cock",
  "pussy",
  "asshole",
  "bastard",
  "slut",
  "whore",
  "nigger",
  "nigga",
  "faggot",
  "fag",
  "retard",
  "kike",
  "spic",
  "chink",
  "twat",
]);

const SLURS = ["nigger", "nigga", "faggot", "kike", "chink", "retard"];

const LATE_POINTS_PER_SEC = 60;
const LATE_GRACE = 150;
const LATE_HARD_CAP = 200000;

export function maxScoreForElapsed(
  elapsedSec: number,
  game: "snooze-dash" | "grok-made-me-late" = "snooze-dash",
): number {
  if (game === "grok-made-me-late") {
    const age = Math.max(0, elapsedSec);
    return Math.min(LATE_HARD_CAP, Math.floor(age * LATE_POINTS_PER_SEC) + LATE_GRACE);
  }
  const t = Math.max(0, elapsedSec) + CLOCK_SLACK_SEC;
  return Math.min(HARD_CAP, Math.floor(t * POINTS_PER_SEC) + SLACK_POINTS);
}

export function cleanNickname(
  raw: unknown,
): { ok: true; name: string } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Enter a nickname." };
  const stripped = raw
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const chars = [...stripped];
  if (chars.length === 0) return { ok: false, error: "Enter a nickname." };
  if (chars.length > 16) return { ok: false, error: "Nicknames can be 16 characters." };
  if (isBad(stripped)) return { ok: false, error: "Pick a different nickname." };
  return { ok: true, name: stripped };
}

function isBad(name: string): boolean {
  const spaced = name
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/[^a-z]+/g, " ");
  const words = spaced.split(" ").filter((w) => w.length > 0);
  if (words.some((w) => WORDS.has(w))) return true;
  const flat = spaced.replace(/ /g, "").replace(/(.)\1{2,}/g, "$1$1");
  return SLURS.some((s) => flat.includes(s));
}

export const DEFAULT_GAME = "snooze-dash";

const GAMES = new Set(["snooze-dash", "grok-made-me-late"]);

export type GameId = "snooze-dash" | "grok-made-me-late";

export function parseGame(
  raw: string | null,
): { ok: true; game: GameId } | { ok: false; error: string } {
  if (raw === null) return { ok: true, game: DEFAULT_GAME };
  if (GAMES.has(raw)) return { ok: true, game: raw as GameId };
  return { ok: false, error: "Unknown game." };
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
