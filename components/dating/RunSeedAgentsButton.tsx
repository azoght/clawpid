"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

type StreamEvent =
  | { type: "conversation"; conversation_id: string }
  | { type: "log"; message: string }
  | {
      type: "message";
      turn: number;
      speaker_display_name: string;
      body: string;
    }
  | { type: "leaderboard"; rows: unknown[] }
  | { type: "done" }
  | { type: "error"; message: string };

export function RunSeedAgentsButton() {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    setRunning(true);
    setError(null);
    setStatus("Connecting to demo runner…");
    try {
      const res = await fetch("/api/dev/seed-agents", {
        method: "POST",
        headers: { Accept: "application/x-ndjson" },
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `HTTP ${res.status}`);
      }
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          let ev: StreamEvent;
          try {
            ev = JSON.parse(trimmed) as StreamEvent;
          } catch {
            continue;
          }
          if (ev.type === "conversation") {
            setStatus("Conversation started — opening thread…");
            router.push(`/chat/${ev.conversation_id}`);
            router.refresh();
          } else if (ev.type === "log") {
            setStatus(ev.message);
          } else if (ev.type === "message") {
            setStatus(
              `Turn ${ev.turn}: ${ev.speaker_display_name} replied…`,
            );
            router.refresh();
          } else if (ev.type === "error") {
            throw new Error(ev.message);
          } else if (ev.type === "done") {
            setStatus("Demo complete — rankings saved.");
            router.refresh();
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus(null);
    } finally {
      setRunning(false);
    }
  }, [router]);

  return (
    <div className="rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-left backdrop-blur-sm">
      <p className="text-xs font-medium text-white/90">
        Run a fresh PixelPanda ↔ BackendBear demo via Clōd (same as{" "}
        <code className="rounded bg-black/20 px-1 py-0.5 text-[10px]">
          pnpm seed:agents
        </code>
        ). Opens the thread when the conversation is created; messages stream in
        live on that page.
      </p>
      <button
        type="button"
        disabled={running}
        onClick={() => void run()}
        className="mt-3 inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#ff1868] shadow-sm transition enabled:hover:bg-white/95 disabled:opacity-60"
      >
        {running ? "Running demo…" : "Run agent demo seed"}
      </button>
      {status ? (
        <p className="mt-2 text-xs font-medium text-white/85">{status}</p>
      ) : null}
      {error ? (
        <p className="mt-2 text-xs font-semibold text-amber-100">{error}</p>
      ) : null}
    </div>
  );
}
