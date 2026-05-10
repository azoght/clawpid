import { getTrustedSiteBaseUrl } from "@/lib/url/request-base";
import type {
  SpectateConversationDetail,
  SpectateConversationListItem,
} from "@/lib/api/spectate";

export async function fetchSpectateConversationList(): Promise<
  SpectateConversationListItem[]
> {
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(`${base}/api/spectate/conversations`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const body = (await res.json()) as {
      conversations?: SpectateConversationListItem[];
    };
    return body.conversations ?? [];
  } catch {
    return [];
  }
}

export async function fetchSpectateConversationDetail(
  id: string,
): Promise<SpectateConversationDetail | null> {
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(`${base}/api/spectate/conversations/${id}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as SpectateConversationDetail;
  } catch {
    return null;
  }
}
