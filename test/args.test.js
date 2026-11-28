import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseArgs, getHelpText } from "../src/args.js";

describe("parseArgs", () => {
  it("parses default empty args", () => {
    assert.deepEqual(parseArgs([]), {
      help: false,
      version: false,
      dryRun: false,
      unknown: [],
    });
  });

  it("parses --help and -h", () => {
    assert.equal(parseArgs(["--help"]).help, true);
    assert.equal(parseArgs(["-h"]).help, true);
  });

  it("parses --version and -v", () => {
    assert.equal(parseArgs(["--version"]).version, true);
    assert.equal(parseArgs(["-v"]).version, true);
  });

  it("parses --dry-run", () => {
    assert.equal(parseArgs(["--dry-run"]).dryRun, true);
  });

  it("collects unknown flags", () => {
    assert.deepEqual(parseArgs(["--foo", "-x"]).unknown, ["--foo", "-x"]);
  });
});

describe("getHelpText", () => {
  it("includes usage and options", () => {
    const text = getHelpText();
    assert.match(text, /npx gh-repo-cleaner/);
    assert.match(text, /--dry-run/);
  });
});
