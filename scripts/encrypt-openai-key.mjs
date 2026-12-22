import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

function readLocalKey() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY.trim();
  if (!existsSync(".env.local")) return "";
  const match = readFileSync(".env.local", "utf8").match(/^OPENAI_API_KEY=(.*)$/m);
  return match?.[1]?.trim().replace(/^["']|["']$/g, "") ?? "";
}

const key = readLocalKey();
if (!key) {
  console.error("Add OPENAI_API_KEY to .env.local first. The value is never printed.");
  process.exit(1);
}

const result = spawnSync("npx", ["dotenvx", "set", "OPENAI_API_KEY", key, "-f", ".env"], {
  stdio: ["ignore", "pipe", "pipe"],
  encoding: "utf8",
});

if (result.status !== 0) {
  console.error("Could not encrypt OPENAI_API_KEY.");
  process.exit(result.status ?? 1);
}

const envFile = readFileSync(".env", "utf8");
if (!envFile.includes("OPENAI_API_KEY=") || envFile.includes(`OPENAI_API_KEY=${key}`)) {
  console.error("OPENAI_API_KEY is still plaintext. Encryption did not complete.");
  process.exit(1);
}

console.log("OPENAI_API_KEY is encrypted in .env. Keep .env.keys private.");
