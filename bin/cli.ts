#!/usr/bin/env node

import { createRequire } from "node:module";
import { parseArgs, getHelpText } from "../src/args.js";
import { resolveToken } from "../src/auth.js";
import { fetchAuthenticatedUser, fetchOwnedRepositories } from "../src/github.js";
import { selectRepositories } from "../src/selector.js";
import { runDeletion } from "../src/runner.js";

const require = createRequire(import.meta.url);
const pkg = require("../../package.json") as { version: string };

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.unknown.length > 0) {
    console.error(`Unknown option(s): ${args.unknown.join(", ")}`);
    console.error("Run with --help for usage.");
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    console.log(getHelpText());
    return;
  }

  if (args.version) {
    console.log(pkg.version);
    return;
  }

  const token = await resolveToken();
  if (!token) {
    console.error("❌ No GitHub token provided. Aborting.");
    process.exitCode = 1;
    return;
  }

  console.log("🔍 Authenticating with GitHub...");
  const user = await fetchAuthenticatedUser(token);
  console.log(`✅ Logged in as @${user.login}`);

  console.log("📦 Fetching your owned repositories...");
  const repos = await fetchOwnedRepositories(token);

  if (repos.length === 0) {
    console.log("No owned repositories found.");
    return;
  }

  const selected = await selectRepositories(repos);
  if (!selected || selected.length === 0) {
    console.log("No repositories selected. Exiting.");
    return;
  }

  await runDeletion({
    owner: user.login,
    token,
    repos: selected,
    dryRun: args.dryRun,
  });
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`❌ ${message}`);
  process.exitCode = 1;
});
