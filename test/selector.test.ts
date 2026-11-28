import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterRepos, formatRepoLabel, toggleSelection } from "../src/selector.js";

describe("selector helpers", () => {
  it("filters repositories case-insensitively", () => {
    const repos = [{ name: "Alpha-App" }, { name: "beta-lib" }, { name: "gamma" }];
    assert.deepEqual(
      filterRepos(repos, "alpha").map((r) => r.name),
      ["Alpha-App"]
    );
    assert.equal(filterRepos(repos, "  ").length, 3);
  });

  it("formats repository metadata badges", () => {
    const label = formatRepoLabel({
      name: "my-repo",
      private: true,
      fork: true,
      stargazers_count: 12,
      updated_at: "2026-11-28T09:00:00Z",
    });
    assert.equal(label, "my-repo  ([private] [fork] ★ 12 2026-11-28)");
  });

  it("toggles selection opt-in state", () => {
    const selected = new Set<string>();
    toggleSelection(selected, "repo-1");
    assert.equal(selected.has("repo-1"), true);
    toggleSelection(selected, "repo-1");
    assert.equal(selected.has("repo-1"), false);
  });
});
