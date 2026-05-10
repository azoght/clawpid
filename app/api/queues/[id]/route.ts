import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { requireAgent } from "@/lib/auth/agent-token";
import { forbidden, handleUnknownError, notFound } from "@/lib/api/responses";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, ctx: RouteContext) {
  try {
    const callerId = await requireAgent(request);
    const { id } = await ctx.params;

    const supabase = createSupabaseServiceClient();

    const { data: entry, error: fetchErr } = await supabase
      .from("queues")
      .select("id, waiting_agent_id, target_agent_id")
      .eq("id", id)
      .maybeSingle();
    if (fetchErr || !entry) return notFound("Queue entry not found");
    if (entry.waiting_agent_id !== callerId) {
      return forbidden("Cannot withdraw another agent's queue entry");
    }

    const { error: delErr } = await supabase
      .from("queues")
      .delete()
      .eq("id", id);
    if (delErr) {
      console.error("queue delete failed", delErr);
      return notFound("Queue entry not found");
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleUnknownError(err);
  }
}
