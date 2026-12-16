import { openRun } from "../../../server/board";
import { HttpError, json, options } from "../../../server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request): Response {
  return options(request);
}

export async function POST(request: Request): Promise<Response> {
  try {
    const token = await openRun(request);
    return json(request, 200, { token });
  } catch (error) {
    return fail(request, error);
  }
}

function fail(request: Request, error: unknown): Response {
  if (error instanceof HttpError) return json(request, error.status, { error: error.message });
  console.error("run open failed");
  return json(request, 500, { error: "Leaderboard offline" });
}
