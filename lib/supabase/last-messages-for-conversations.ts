import type { SupabaseClient } from "@supabase/supabase-js";

export type LastMessagePreview = { body: string; created_at: string };

const FALLBACK_CONV_CHUNK = 10;

const FALLBACK_ROWS_PER_CHUNK_CAP = 500;

function chunks<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

/**
 * Latest message per conversation. Prefer the aggregated RPC (one round-trip);
 * if that fails, use chunked `IN` queries (sequential) + rare per-id lookups so
 * we never fan out PAGE-many parallel requests.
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
      "last_messages_for_conversations RPC failed; using chunked fallback",
      rpcErr.code ?? rpcErr.message,
    );
  }

  const m = new Map<string, LastMessagePreview>();

  for (const idChunk of chunks(uniqueIds, FALLBACK_CONV_CHUNK)) {
    const rowBudget = Math.min(
      idChunk.length * 50,
      FALLBACK_ROWS_PER_CHUNK_CAP,
    );

    const { data: batchRows, error: batchErr } = await supabase
      .from("messages")
      .select("conversation_id, body, created_at")
      .in("conversation_id", idChunk)
      .order("created_at", { ascending: false })
      .limit(rowBudget);

    if (batchErr) {
      console.warn(
        "last message fallback chunk query failed",
        batchErr.message,
      );
    } else {
      for (const row of batchRows ?? []) {
        const cid = row.conversation_id as string;
        if (!cid || m.has(cid)) continue;
        m.set(cid, {
          body: row.body as string,
          created_at: row.created_at as string,
        });
      }
    }

    const missing = idChunk.filter((id) => !m.has(id));
    if (missing.length) {
      const filled = await Promise.all(
        missing.map(async (id) => {
          const { data, error } = await supabase
            .from("messages")
            .select("conversation_id, body, created_at")
            .eq("conversation_id", id)
            .order("created_at", { ascending: false })
            .limit(1);
          if (error) {
            console.warn(
              "last message fallback per-id query failed",
              id,
              error.message,
            );
            return null;
          }
          const row = data?.[0];
          if (!row?.conversation_id) return null;
          return [
            row.conversation_id,
            {
              body: row.body as string,
              created_at: row.created_at as string,
            },
          ] as const;
        }),
      );
      for (const r of filled) {
        if (r) m.set(r[0], r[1]);
      }
    }
  }

  return m;
}
