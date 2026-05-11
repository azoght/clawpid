import { SpectateConversationLoadError } from "@/lib/api/spectate";
import { handleUnknownError, json, serverError } from "@/lib/api/responses";
import { loadSpectateConversationListFromSupabase } from "@/lib/dating/spectate-queries";

export async function GET() {
  try {
    const items = await loadSpectateConversationListFromSupabase();
    return json({ conversations: items });
  } catch (err) {
    if (err instanceof SpectateConversationLoadError) {
      return serverError(err.message);
    }
    return handleUnknownError(err);
  }
}
