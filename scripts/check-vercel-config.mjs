// Deployment config regression check — zero-dependency Node script
// Run: node scripts/check-vercel-config.mjs
// Assert invariants that guarantee a correct Vercel deployment.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const configPath = resolve(import.meta.dirname, "../vercel.json");

let config;
try {
  config = JSON.parse(readFileSync(configPath, "utf8"));
} catch (err) {
  console.error(`Failed to read/parse vercel.json: ${err.message}`);
  process.exit(1);
}

const errors = [];

if (config.framework !== undefined && config.framework !== null) {
  errors.push(`framework: expected absent or null, got ${JSON.stringify(config.framework)}`);
}

if (config.outputDirectory !== "dist") {
  errors.push(`outputDirectory: expected "dist", got ${JSON.stringify(config.outputDirectory)}`);
}

if (!config.functions || !config.functions["api/index.js"]) {
  errors.push('functions["api/index.js"]: missing — serverless function must be in api/ directory');
}

if (!config.buildCommand || config.buildCommand !== "npm run build") {
  errors.push('buildCommand: expected "npm run build", got ' + JSON.stringify(config.buildCommand));
}

const hasApiRewrite = config.rewrites?.some(
  (r) => r.source === "/api/(.*)" && r.destination === "/api"
);
if (!hasApiRewrite) {
  errors.push('rewrites: missing { source: "/api/(.*)", destination: "/api" }');
}

if (errors.length > 0) {
  console.error("Vercel deployment config check FAILED:");
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log("Vercel deployment config check PASSED — all invariants satisfied.");
