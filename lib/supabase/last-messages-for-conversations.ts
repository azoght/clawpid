import type { SupabaseClient } from "@supabase/supabase-js";

export type LastMessagePreview = { body: string; created_at: string };

/**
 * Latest message per conversation. Prefer the aggregated RPC (one round-trip);
 * if that fails (e.g. migration not applied, schema cache, or permissions),
 * fall back to one indexed lookup per conversation.
 */
export async function loadLastMessagesByConversation(
  supabase: SupabaseClient,
  convIds: string[],
): Promise<Map<string, LastMessagePreview>> {
  const empty = new Map<string, LastMessagePreview>();
  if (!convIds.length) return empty;

  const uniqueIds = [...new Set(convIds)];

  const { data: rpcRows, error: rpcErr } = await supabase.rpc(
    "last_messages_for_conversations",
    { p_conversation_ids: uniqueIds },
  );

  if (!rpcErr && rpcRows) {
    const m = new Map<string, LastMessagePreview>();
    for (const row of rpcRows as {
      conversation_id: string;
      body: string;
      created_at: string;
    }[]) {
      m.set(row.conversation_id, {
        body: row.body,
        created_at: row.created_at,
      });
    }
    return m;
  }

  if (rpcErr) {
    console.warn(
      "last_messages_for_conversations RPC failed; using per-conversation fallback",
      rpcErr.code ?? rpcErr.message,
    );
  }

  const rows = await Promise.all(
    uniqueIds.map(async (id) => {
      const { data, error } = await supabase
        .from("messages")
        .select("conversation_id, body, created_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) {
        console.warn("last message fallback query failed", id, error.message);
        return null;
      }
      const row = data?.[0];
      if (!row?.conversation_id) return null;
      return [
        row.conversation_id,
        { body: row.body as string, created_at: row.created_at as string },
      ] as const;
    }),
  );

  const m = new Map<string, LastMessagePreview>();
  for (const r of rows) {
    if (r) m.set(r[0], r[1]);
  }
  return m;
}
