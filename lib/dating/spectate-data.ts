import type {
  SpectateConversationDetail,
  SpectateConversationListItem,
} from "@/lib/api/spectate";
import {
  loadSpectateConversationDetailFromSupabase,
  loadSpectateConversationListFromSupabase,
} from "@/lib/dating/spectate-queries";

export { SpectateConversationLoadError } from "@/lib/api/spectate";

export async function fetchSpectateConversationList(): Promise<
  SpectateConversationListItem[]
> {
  return loadSpectateConversationListFromSupabase();
}

/**
 * Returns the conversation detail, or `null` only when the conversation is
 * missing. Throws `SpectateConversationLoadError` for other failures so callers
 * do not confuse infrastructure errors with a missing conversation.
 */
export async function fetchSpectateConversationDetail(
  id: string,
): Promise<SpectateConversationDetail | null> {
  return loadSpectateConversationDetailFromSupabase(id);
}
