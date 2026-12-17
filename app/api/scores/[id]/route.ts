import { limitDeletes, removeScore } from "../../../../server/board";
import { field, HttpError, json, options, readJson } from "../../../../server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request): Response {
  return options(request);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const { id } = await context.params;
    await limitDeletes(request);
    const body = await readJson(request);
    const removed = await removeScore(id, field(body, "deleteToken"));
    if (!removed) return json(request, 404, { error: "Score not found." });
    return json(request, 200, { ok: true });
  } catch (error) {
    if (error instanceof HttpError) return json(request, error.status, { error: error.message });
    console.error("score delete failed");
    return json(request, 500, { error: "Leaderboard offline" });
  }
}
