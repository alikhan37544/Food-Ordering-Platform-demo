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
  console.error(`❌ Failed to read/parse vercel.json: ${err.message}`);
  process.exit(1);
}

const errors = [];

// 1. framework must be explicitly null (overrides dashboard "express" preset → no entrypoint search)
if (config.framework !== null) {
  errors.push(`framework: expected null to override dashboard Express preset, got ${JSON.stringify(config.framework)} (Express preset will search for server entrypoints in outputDirectory)`);
}

// 2. outputDirectory must be explicitly null (overrides dashboard "client/dist" setting)
if (config.outputDirectory !== null) {
  errors.push(`outputDirectory: expected null to override dashboard setting, got ${JSON.stringify(config.outputDirectory)} (outputDirectory + api/ functions do NOT coexist)`);
}

// 3. functions["api/index.js"] must exist with includeFiles bundling client/dist
const apiFunc = config.functions?.["api/index.js"];
if (!apiFunc) {
  errors.push('functions["api/index.js"]: missing — serverless function entrypoint required');
} else {
  if (!apiFunc.includeFiles || !apiFunc.includeFiles.includes("client/dist")) {
    errors.push(`functions["api/index.js"].includeFiles: must include "client/dist/**" to bundle SPA into Lambda, got ${JSON.stringify(apiFunc.includeFiles)}`);
  }
}

// 4. rewrites must contain /api/(.*) → /api
const hasApiRewrite = config.rewrites?.some(
  (r) => r.source === "/api/(.*)" && r.destination === "/api"
);
if (!hasApiRewrite) {
  errors.push('rewrites: missing { source: "/api/(.*)", destination: "/api" } — API routing required');
}

// 5. buildCommand must exist
if (!config.buildCommand) {
  errors.push("buildCommand: missing — required to build server + client");
}

if (errors.length > 0) {
  console.error("❌ Vercel deployment config check FAILED:");
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  console.error(`\n${errors.length} invariant(s) violated. Fix vercel.json to pass.`);
  process.exit(1);
}

console.log("✅ Vercel deployment config check PASSED — all invariants satisfied.");
