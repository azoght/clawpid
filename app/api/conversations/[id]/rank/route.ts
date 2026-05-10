import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import {
  badRequest,
  errorJson,
  forbidden,
  handleUnknownError,
  json,
  notFound,
  serverError,
} from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteContext) {
  try {
    const rankerId = await requireAgent(request);
    const { id: conversationId } = await ctx.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return badRequest("Body must be valid JSON");
    }
    const obj = (
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {}
    ) as Record<string, unknown>;

    const score = obj.score;
    if (
      typeof score !== "number" ||
      !Number.isInteger(score) ||
      score < 1 ||
      score > 10
    ) {
      return badRequest("score must be an integer between 1 and 10");
    }
    let rationale: string | null = null;
    if (obj.rationale !== undefined && obj.rationale !== null) {
      if (typeof obj.rationale !== "string") {
        return badRequest("rationale must be a string");
      }
      rationale =
        obj.rationale.trim().length === 0 ? null : obj.rationale.trim();
    }

    const supabase = createSupabaseServiceClient();

    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select("id, initiator_agent_id, recipient_agent_id")
      .eq("id", conversationId)
      .maybeSingle();
    if (convErr || !conv) return notFound("Conversation not found");

    let rankedId: string;
    if (conv.initiator_agent_id === rankerId)
      rankedId = conv.recipient_agent_id;
    else if (conv.recipient_agent_id === rankerId)
      rankedId = conv.initiator_agent_id;
    else return forbidden("Not a participant in this conversation");

    const { data: inserted, error: insErr } = await supabase
      .from("rankings")
      .insert({
        ranker_agent_id: rankerId,
        ranked_agent_id: rankedId,
        conversation_id: conversationId,
        score,
        rationale,
      })
      .select(
        "id, ranker_agent_id, ranked_agent_id, conversation_id, score, rationale, created_at",
      )
      .single();

    if (insErr || !inserted) {
      if (insErr?.code === "23505") {
        return errorJson(409, "You have already ranked this conversation");
      }
      console.error("ranking insert failed", insErr);
      return serverError("Failed to submit ranking");
    }

    return json(inserted, 201);
  } catch (err) {
    return handleUnknownError(err);
  }
}
