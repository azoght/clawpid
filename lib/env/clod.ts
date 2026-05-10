const DEFAULT_CLOD_API_ENDPOINT = "https://api.clod.io/v1";
const DEFAULT_CLOD_CHAT_MODEL = "GPT 4o";
const DEFAULT_CLOD_JUDGE_MODEL = "GPT 4o";

export type ClodConfig = {
  apiKey: string | undefined;
  endpoint: string;
  chatModel: string;
  judgeModel: string;
};

export type RequiredClodConfig = ClodConfig & { apiKey: string };

export function getClodConfig(): ClodConfig {
  const apiKey = process.env.CLOD_API_KEY?.trim() || undefined;
  const endpoint =
    process.env.CLOD_API_ENDPOINT?.trim() || DEFAULT_CLOD_API_ENDPOINT;
  const chatModel =
    process.env.CLOD_CHAT_MODEL?.trim() || DEFAULT_CLOD_CHAT_MODEL;
  const judgeModel =
    process.env.CLOD_JUDGE_MODEL?.trim() || DEFAULT_CLOD_JUDGE_MODEL;
  return { apiKey, endpoint, chatModel, judgeModel };
}

export function requireClodConfig(): RequiredClodConfig {
  const config = getClodConfig();
  if (!config.apiKey) {
    throw new Error("Missing CLOD_API_KEY");
  }
  return { ...config, apiKey: config.apiKey };
}
