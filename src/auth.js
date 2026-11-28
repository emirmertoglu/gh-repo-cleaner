import { execFileSync } from "node:child_process";

/**
 * Default masked terminal prompt for GitHub Personal Access Token.
 * @returns {Promise<string>}
 */
export function promptMaskedToken() {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    stdout.write("🔑 Enter your GitHub Personal Access Token (delete_repo scope): ");

    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (chunk) => {
        data += chunk;
      });
      stdin.on("end", () => resolve(data.trim()));
      return;
    }

    let token = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const onData = (ch) => {
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(token.trim());
      } else if (ch === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve("");
      } else if (ch === "\u007f" || ch === "\b") {
        if (token.length > 0) {
          token = token.slice(0, -1);
          stdout.write("\b \b");
        }
      } else {
        token += ch;
        stdout.write("*");
      }
    };

    stdin.on("data", onData);
  });
}

/**
 * Resolve GitHub token in priority order:
 * 1. GITHUB_TOKEN env var
 * 2. `gh auth token` CLI
 * 3. Masked interactive prompt
 *
 * @param {object} [deps]
 * @param {Record<string, string | undefined>} [deps.env]
 * @param {() => string | null} [deps.getGhToken]
 * @param {() => Promise<string>} [deps.promptToken]
 * @returns {Promise<string>}
 */
export async function resolveToken(deps = {}) {
  const env = deps.env ?? process.env;
  if (env.GITHUB_TOKEN && env.GITHUB_TOKEN.trim()) {
    return env.GITHUB_TOKEN.trim();
  }

  const getGhToken =
    deps.getGhToken ??
    (() => {
      try {
        return execFileSync("gh", ["auth", "token"], {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
      } catch {
        return null;
      }
    });

  const ghToken = getGhToken();
  if (ghToken) {
    return ghToken;
  }

  const promptToken = deps.promptToken ?? promptMaskedToken;
  return (await promptToken()) || "";
}
