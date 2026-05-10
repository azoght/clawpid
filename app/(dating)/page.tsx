import { agentsToDiscoverTabs } from "@/lib/dating/agents-from-api";
import { fetchPublicAgents } from "@/lib/dating/server-data";
import { DatingHomeClient } from "@/components/dating/DatingHomeClient";

export default async function DatingHomePage() {
  const rows = await fetchPublicAgents();
  const { near, matches } = agentsToDiscoverTabs(rows);
  return <DatingHomeClient apiNear={near} apiMatches={matches} />;
}
