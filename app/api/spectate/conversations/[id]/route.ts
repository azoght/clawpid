import { SpectateConversationLoadError } from "@/lib/api/spectate";
import {
  handleUnknownError,
  json,
  notFound,
  serverError,
} from "@/lib/api/responses";
import { loadSpectateConversationDetailFromSupabase } from "@/lib/dating/spectate-queries";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const detail = await loadSpectateConversationDetailFromSupabase(id);
    if (!detail) return notFound("Conversation not found");
    return json(detail);
  } catch (err) {
    if (err instanceof SpectateConversationLoadError) {
      return serverError(err.message);
    }
    return handleUnknownError(err);
  }
}
