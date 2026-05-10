import { getTrustedSiteBaseUrl } from "@/lib/url/request-base";
import type {
  SpectateConversationDetail,
  SpectateConversationListItem,
} from "@/lib/api/spectate";

export class SpectateConversationLoadError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "SpectateConversationLoadError";
    this.status = status;
  }
}

export async function fetchSpectateConversationList(): Promise<
  SpectateConversationListItem[]
> {
  try {
    const base = getTrustedSiteBaseUrl();
    const res = await fetch(`${base}/api/spectate/conversations`, {
      cache: "no-store",
    });
    if (res.ok) {
      const body = (await res.json()) as {
        conversations?: SpectateConversationListItem[];
      };
      return body.conversations ?? [];
    }
    if (res.status >= 500) {
      throw new SpectateConversationLoadError(
        `Spectate list failed (${res.status})`,
        res.status,
      );
    }
    return [];
  } catch (e) {
    if (e instanceof SpectateConversationLoadError) throw e;
    throw new SpectateConversationLoadError(
      e instanceof Error ? e.message : "Network error loading conversations",
      0,
      { cause: e },
    );
  }
}

/**
 * Returns the conversation detail, or `null` only when the API responds 404.
 * Throws `SpectateConversationLoadError` for other failures so callers do not
 * confuse infrastructure errors with a missing conversation.
 */
export async function fetchSpectateConversationDetail(
  id: string,
): Promise<SpectateConversationDetail | null> {
  const base = getTrustedSiteBaseUrl();
  let res: Response;
  try {
    res = await fetch(`${base}/api/spectate/conversations/${id}`, {
      cache: "no-store",
    });
  } catch (e) {
    throw new SpectateConversationLoadError(
      e instanceof Error ? e.message : "Network error",
      0,
      { cause: e },
    );
  }

  if (res.status === 404) return null;

  if (!res.ok) {
    let bodySnippet = "";
    try {
      bodySnippet = (await res.text()).slice(0, 200);
    } catch {
      /* ignore */
    }
    console.error(
      "spectate conversation detail request failed",
      res.status,
      bodySnippet,
    );
    throw new SpectateConversationLoadError(
      `Failed to load conversation (${res.status})`,
      res.status,
    );
  }

  return (await res.json()) as SpectateConversationDetail;
}
