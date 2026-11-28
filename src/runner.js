import { createInterface } from "node:readline/promises";
import { deleteRepository, RateLimitError } from "./github.js";

async function defaultConfirm(repos) {
  console.log(`\n⚠️  You are about to PERMANENTLY DELETE ${repos.length} repository(ies):`);
  for (const repo of repos) {
    console.log(`   - ${repo.name}`);
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`\nType DELETE to confirm: `);
    return answer.trim() === "DELETE";
  } finally {
    rl.close();
  }
}

/**
 * Execute dry-run preview or sequential deletion with confirmation and summary.
 * @param {object} opts
 * @param {string} opts.owner
 * @param {string} opts.token
 * @param {Array<{ name: string }>} opts.repos
 * @param {boolean} [opts.dryRun]
 * @param {(repos: Array<{ name: string }>) => Promise<boolean>} [opts.confirmFn]
 * @param {(owner: string, name: string, token: string) => Promise<void>} [opts.deleteFn]
 */
export async function runDeletion({
  owner,
  token,
  repos,
  dryRun = false,
  confirmFn = defaultConfirm,
  deleteFn = deleteRepository,
}) {
  if (dryRun) {
    console.log(`\n[dry-run] Would delete ${repos.length} repository(ies):`);
    for (const repo of repos) {
      console.log(`  - ${owner}/${repo.name}`);
    }
    return { deleted: 0, failed: 0, dryRun: true };
  }

  const confirmed = await confirmFn(repos);
  if (!confirmed) {
    console.log("Deletion cancelled.");
    return { deleted: 0, failed: 0, cancelled: true };
  }

  let deleted = 0;
  let failed = 0;

  for (const repo of repos) {
    try {
      await deleteFn(owner, repo.name, token);
      console.log(`✅ Deleted: ${repo.name}`);
      deleted++;
    } catch (err) {
      if (err instanceof RateLimitError) {
        console.error(`⛔ ${err.message} Stopping remaining deletions.`);
        failed += repos.length - deleted - failed;
        break;
      }
      console.error(`❌ Failed to delete ${repo.name}: ${err.message}`);
      failed++;
    }
  }

  console.log(`\nSummary: ${deleted} deleted, ${failed} failed.`);
  return { deleted, failed };
}
