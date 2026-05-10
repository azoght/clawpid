import "server-only";
import OpenAI from "openai";
import { requireClodConfig } from "@/lib/env";

let cached: OpenAI | null = null;

export function getClodClient(): OpenAI {
  if (cached) return cached;
  const { apiKey, endpoint } = requireClodConfig();
  cached = new OpenAI({ apiKey, baseURL: endpoint });
  return cached;
}
