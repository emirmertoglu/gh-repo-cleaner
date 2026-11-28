import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  fetchAuthenticatedUser,
  fetchOwnedRepositories,
  deleteRepository,
  RateLimitError,
} from "../src/github.js";

describe("github client", () => {
  it("fetches authenticated user", async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({ login: "emirxmertoglu" }),
    });

    const user = await fetchAuthenticatedUser("tok", mockFetch);
    assert.equal(user.login, "emirxmertoglu");
  });

  it("paginates owned repositories with affiliation=owner", async () => {
    const calls = [];
    const page1 = Array.from({ length: 100 }, (_, i) => ({ name: `repo-${i}` }));
    const page2 = [{ name: "repo-100" }];

    const mockFetch = async (url) => {
      calls.push(url);
      const data = url.endsWith("page=1") ? page1 : page2;
      return { ok: true, status: 200, json: async () => data };
    };

    const repos = await fetchOwnedRepositories("tok", mockFetch);
    assert.equal(repos.length, 101);
    assert.match(calls[0], /affiliation=owner/);
    assert.match(calls[0], /page=1/);
    assert.match(calls[1], /page=2/);
  });

  it("throws RateLimitError on 429 during deletion", async () => {
    const mockFetch = async () => ({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      headers: new Map(),
    });

    await assert.rejects(
      () => deleteRepository("emir", "test-repo", "tok", mockFetch),
      RateLimitError
    );
  });
});
