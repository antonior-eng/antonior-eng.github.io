import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sql, withTx, type Sql } from "./db";
import { HttpError, clientKey } from "./http";
import { cleanNickname, isUuid, maxScoreForElapsed, parseGame, MAX_RUN_SEC, type GameId } from "./rules";

const RUN_LIMIT = 120;
const SCORE_LIMIT = 20;
const READ_LIMIT = 120;
const DELETE_LIMIT = 20;

export type BoardRow = {
  id: string;
  nickname: string;
  score: number;
  rank: number;
  mine: boolean;
};

const DAY = `(date_trunc('day', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles')`;

export async function openRun(request: Request): Promise<string> {
  await limit(request, "run");
  await sql("delete from run_tokens where created_at < now() - interval '24 hours'");
  const token = randomUUID();
  await sql("insert into run_tokens (token) values ($1)", [token]);
  return token;
}

export function requireGame(raw: string | null): GameId {
  const parsed = parseGame(raw);
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  return parsed.game;
}

export async function postScore(
  request: Request,
  body: unknown,
  gameRaw: string | null,
): Promise<{ id: string; nickname: string; game: GameId; deleteToken: string }> {
  await limit(request, "score");
  const game = requireGame(gameRaw);
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const nick = cleanNickname(record.nickname);
  if (!nick.ok) throw new HttpError(400, nick.error);
  const score = record.score;
  if (!Number.isInteger(score) || (score as number) < 1) {
    throw new HttpError(400, "Score has to be a whole number above zero.");
  }
  if (!isUuid(record.token)) throw new HttpError(400, "That run is not available.");
  const token = record.token;
  const points = score as number;
  const deleteToken = randomBytes(18).toString("base64url");
  const deleteHash = createHash("sha256").update(deleteToken).digest("hex");
  const id = randomUUID();

  await withTx(async (q) => {
    const rows = await q<{ elapsed: number | string }>(
      `select extract(epoch from (clock_timestamp() - created_at)) as elapsed
       from run_tokens where token = $1 and used_at is null`,
      [token],
    );
    if (rows.length === 0) throw new HttpError(400, "That run is not available.");
    const elapsed = Number(rows[0].elapsed);
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > MAX_RUN_SEC) {
      throw new HttpError(400, "That run expired.");
    }
    if (points > maxScoreForElapsed(elapsed, game)) {
      throw new HttpError(400, "That score doesn't match the length of the run.");
    }
    const used = await q(
      "update run_tokens set used_at = clock_timestamp() where token = $1 and used_at is null returning token",
      [token],
    );
    if (used.length === 0) throw new HttpError(400, "That run is not available.");
    await q(
      `insert into scores (id, nickname, score, duration_ms, delete_token_hash, game)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, nick.name, points, Math.round(elapsed * 1000), deleteHash, game],
    );
  });

  return { id, nickname: nick.name, game, deleteToken };
}

export async function leaderboard(
  entry: string | null,
  gameRaw: string | null,
): Promise<{
  game: GameId;
  today: BoardRow[];
  allTime: BoardRow[];
}> {
  const game = requireGame(gameRaw);
  const mine = entry && isUuid(entry) ? entry : null;
  const [today, allTime] = await Promise.all([rankedToday(mine, game), rankedAll(mine, game)]);
  return { game, today, allTime };
}

export async function removeScore(id: string, deleteToken: unknown): Promise<boolean> {
  if (!isUuid(id) || typeof deleteToken !== "string" || deleteToken.length < 8) return false;
  const deleteHash = createHash("sha256").update(deleteToken).digest("hex");
  const rows = await sql(
    "delete from scores where id = $1 and delete_token_hash = $2 returning id",
    [id, deleteHash],
  );
  return rows.length > 0;
}

function mapRows(
  rows: { id: string; nickname: string; score: number; rank: number | string }[],
  mine: string | null,
): BoardRow[] {
  return rows.map((row) => ({
    id: row.id,
    nickname: row.nickname,
    score: Number(row.score),
    rank: Number(row.rank),
    mine: mine !== null && row.id === mine,
  }));
}

async function rankedAll(mine: string | null, game: GameId): Promise<BoardRow[]> {
  const rows = await sql<{ id: string; nickname: string; score: number; rank: number | string }>(
    `with ranked as (
       select id, nickname, score,
              row_number() over (order by score desc, created_at asc) as rank
       from scores
       where game = $2
     )
     select id, nickname, score, rank from ranked
     where rank <= 10 or id = $1
     order by rank asc`,
    [mine, game],
  );
  return mapRows(rows, mine);
}

async function rankedToday(mine: string | null, game: GameId): Promise<BoardRow[]> {
  const rows = await sql<{ id: string; nickname: string; score: number; rank: number | string }>(
    `with ranked as (
       select id, nickname, score,
              row_number() over (order by score desc, created_at asc) as rank
       from scores
       where game = $2 and created_at >= ${DAY}
     )
     select id, nickname, score, rank from ranked
     where rank <= 10 or id = $1
     order by rank asc`,
    [mine, game],
  );
  return mapRows(rows, mine);
}

async function limit(request: Request, kind: "run" | "score" | "read" | "delete"): Promise<void> {
  const cap =
    kind === "score" ? SCORE_LIMIT : kind === "delete" ? DELETE_LIMIT : kind === "run" ? RUN_LIMIT : READ_LIMIT;
  const ipHash = clientKey(request);
  const count = await withTx(async (q: Sql) => {
    await q(`delete from rate_hits where created_at < now() - interval '1 hour'`);
    await q("insert into rate_hits (ip_hash, kind) values ($1, $2)", [ipHash, kind]);
    const rows = await q<{ n: number | string }>(
      `select count(*)::int as n from rate_hits
       where ip_hash = $1 and kind = $2 and created_at > now() - interval '10 minutes'`,
      [ipHash, kind],
    );
    return Number(rows[0]?.n ?? 0);
  });
  if (count > cap) {
    throw new HttpError(429, "Too many requests from this network. Try again in a few minutes.");
  }
}

export async function limitReads(request: Request): Promise<void> {
  await limit(request, "read");
}

export async function limitDeletes(request: Request): Promise<void> {
  await limit(request, "delete");
}
