/**
 * Push key=value pairs from a dotenv file to GitHub Actions secrets for this repo.
 * Usage: node scripts/gh-sync-secrets.mjs [.env.local]
 *
 * Requires: gh CLI, authenticated with repo scope. Does not print secret values.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

function repoSlug() {
  const r = spawnSync(
    "gh",
    ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"],
    { encoding: "utf8" },
  );
  if (r.status !== 0) {
    throw new Error(
      `gh repo view failed: ${r.stderr || r.stdout || "unknown error"}`,
    );
  }
  return r.stdout.trim();
}

function parseEnv(content) {
  /** @type {Array<[string, string]>} */
  const out = [];
  for (let line of content.split("\n")) {
    line = line.replace(/\r$/, "");
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    if (!key || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let val = t.slice(eq + 1).trim();
    if (!val) continue;
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out.push([key, val]);
  }
  return out;
}

const file = process.argv[2] ?? ".env.local";
const repo = repoSlug();
const pairs = parseEnv(readFileSync(file, "utf8"));

for (const [key] of pairs) {
  if (!/^[_a-zA-Z0-9]+$/.test(key)) {
    throw new Error(`Invalid secret name for GitHub: ${key}`);
  }
}

for (const [key, val] of pairs) {
  const r = spawnSync("gh", ["secret", "set", key, "-R", repo], {
    input: val,
    encoding: "utf8",
  });
  if (r.status !== 0) {
    throw new Error(
      `gh secret set ${key} failed: ${r.stderr || r.stdout || "unknown"}`,
    );
  }
  process.stderr.write(`synced ${key}\n`);
}
