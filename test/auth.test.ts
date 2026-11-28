import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveToken } from "../src/auth.js";

describe("resolveToken", () => {
  it("prefers GITHUB_TOKEN env var over gh CLI and prompt", async () => {
    let ghCalled = false;
    let promptCalled = false;

    const token = await resolveToken({
      env: { GITHUB_TOKEN: "  env-token-123  " },
      getGhToken: () => {
        ghCalled = true;
        return "gh-token";
      },
      promptToken: async () => {
        promptCalled = true;
        return "prompt-token";
      },
    });

    assert.equal(token, "env-token-123");
    assert.equal(ghCalled, false);
    assert.equal(promptCalled, false);
  });

  it("falls back to gh auth token when GITHUB_TOKEN is missing", async () => {
    let promptCalled = false;

    const token = await resolveToken({
      env: {},
      getGhToken: () => "gh-token-456",
      promptToken: async () => {
        promptCalled = true;
        return "prompt-token";
      },
    });

    assert.equal(token, "gh-token-456");
    assert.equal(promptCalled, false);
  });

  it("falls back to masked prompt when env and gh CLI are unavailable", async () => {
    const token = await resolveToken({
      env: {},
      getGhToken: () => null,
      promptToken: async () => "prompt-token-789",
    });

    assert.equal(token, "prompt-token-789");
  });
});
