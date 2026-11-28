/**
 * Parse CLI arguments into an options object.
 * @param {string[]} argv
 * @returns {{ help: boolean, version: boolean, dryRun: boolean, unknown: string[] }}
 */
export function parseArgs(argv) {
  const options = {
    help: false,
    version: false,
    dryRun: false,
    unknown: [],
  };

  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--version" || arg === "-v") {
      options.version = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg.startsWith("-")) {
      options.unknown.push(arg);
    }
  }

  return options;
}

export function getHelpText() {
  return `gh-repo-cleaner — Zero-dependency interactive GitHub repository cleaner

Usage:
  npx gh-repo-cleaner [options]

Options:
  --dry-run       Preview selected repositories without deleting anything
  -h, --help      Show this help message
  -v, --version   Show the CLI version

Authentication:
  1. GITHUB_TOKEN environment variable
  2. GitHub CLI (gh auth token)
  3. Interactive masked prompt`;
}
