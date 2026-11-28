import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runDeletion } from "../src/runner.js";
import { RateLimitError } from "../src/github.js";

describe("runDeletion", () => {
  it("previews without deleting in dry-run mode", async () => {
    let deleteCalled = false;
    const result = await runDeletion({
      owner: "emir",
      token: "tok",
      repos: [{ name: "a" }, { name: "b" }],
      dryRun: true,
      deleteFn: async () => {
        deleteCalled = true;
      },
    });

    assert.equal(deleteCalled, false);
    assert.equal(result.dryRun, true);
  });

  it("aborts when confirmation is declined", async () => {
    let deleteCalled = false;
    const result = await runDeletion({
      owner: "emir",
      token: "tok",
      repos: [{ name: "a" }],
      confirmFn: async () => false,
      deleteFn: async () => {
        deleteCalled = true;
      },
    });

    assert.equal(deleteCalled, false);
    assert.equal(result.cancelled, true);
  });

  it("isolates single-repo errors and continues", async () => {
    const result = await runDeletion({
      owner: "emir",
      token: "tok",
      repos: [{ name: "a" }, { name: "b" }, { name: "c" }],
      confirmFn: async () => true,
      deleteFn: async (_owner, name) => {
        if (name === "b") throw new Error("HTTP 403 Forbidden");
      },
    });

    assert.deepEqual(result, { deleted: 2, failed: 1 });
  });

  it("stops immediately on RateLimitError", async () => {
    const called: string[] = [];
    const result = await runDeletion({
      owner: "emir",
      token: "tok",
      repos: [{ name: "a" }, { name: "b" }, { name: "c" }],
      confirmFn: async () => true,
      deleteFn: async (_owner, name) => {
        called.push(name);
        if (name === "b") throw new RateLimitError();
      },
    });

    assert.deepEqual(called, ["a", "b"]);
    assert.deepEqual(result, { deleted: 1, failed: 2 });
  });
});
