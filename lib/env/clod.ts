const DEFAULT_CLOD_API_ENDPOINT = "https://api.clod.io/v1";

export type ClodConfig = {
  apiKey: string | undefined;
  endpoint: string;
};

export function getClodConfig(): ClodConfig {
  const apiKey = process.env.CLOD_API_KEY?.trim() || undefined;
  const endpoint =
    process.env.CLOD_API_ENDPOINT?.trim() || DEFAULT_CLOD_API_ENDPOINT;
  return { apiKey, endpoint };
}
