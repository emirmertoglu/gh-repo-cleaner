import { createInterface } from "node:readline/promises";
import { deleteRepository, RateLimitError, type GitHubRepo } from "./github.js";

export interface RunDeletionOptions {
  owner: string;
  token: string;
  repos: GitHubRepo[];
  dryRun?: boolean;
  confirmFn?: (repos: GitHubRepo[]) => Promise<boolean>;
  deleteFn?: (owner: string, name: string, token: string) => Promise<void>;
}

export interface RunDeletionResult {
  deleted: number;
  failed: number;
  dryRun?: boolean;
  cancelled?: boolean;
}

async function defaultConfirm(repos: GitHubRepo[]): Promise<boolean> {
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

export async function runDeletion({
  owner,
  token,
  repos,
  dryRun = false,
  confirmFn = defaultConfirm,
  deleteFn = deleteRepository,
}: RunDeletionOptions): Promise<RunDeletionResult> {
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
    } catch (err: unknown) {
      if (err instanceof RateLimitError) {
        console.error(`⛔ ${err.message} Stopping remaining deletions.`);
        failed += repos.length - deleted - failed;
        break;
      }
      const message = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed to delete ${repo.name}: ${message}`);
      failed++;
    }
  }

  console.log(`\nSummary: ${deleted} deleted, ${failed} failed.`);
  return { deleted, failed };
}
