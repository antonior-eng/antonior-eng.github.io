import { leaderboard, limitReads, postScore } from "../../../server/board";
import { HttpError, json, options, readJson } from "../../../server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request): Response {
  return options(request);
}

export async function GET(request: Request): Promise<Response> {
  try {
    await limitReads(request);
    const url = new URL(request.url);
    const board = await leaderboard(url.searchParams.get("entry"), url.searchParams.get("game"));
    return json(request, 200, board);
  } catch (error) {
    return fail(request, error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await readJson(request);
    const saved = await postScore(request, body, new URL(request.url).searchParams.get("game"));
    return json(request, 200, {
      id: saved.id,
      nickname: saved.nickname,
      game: saved.game,
      deleteToken: saved.deleteToken,
    });
  } catch (error) {
    return fail(request, error);
  }
}

function fail(request: Request, error: unknown): Response {
  if (error instanceof HttpError) return json(request, error.status, { error: error.message });
  console.error("scores failed");
  return json(request, 500, { error: "Leaderboard offline" });
}
