# gh-repo-cleaner

[![npm version](https://img.shields.io/npm/v/gh-repo-cleaner.svg)](https://www.npmjs.com/package/gh-repo-cleaner)
[![license](https://img.shields.io/npm/l/gh-repo-cleaner.svg)](https://github.com/emirmertoglu/gh-repo-cleaner/blob/main/LICENSE)
[![node](https://img.shields.io/node/v/gh-repo-cleaner.svg)](https://nodejs.org/)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](https://www.npmjs.com/package/gh-repo-cleaner?activeTab=dependencies)

Zero-dependency interactive CLI to cleanly delete multiple GitHub repositories at once — without cloning a repo, editing code, or installing packages.

## Quick Start

```sh
npx gh-repo-cleaner
```

Preview what would be deleted without making any destructive API calls:

```sh
npx gh-repo-cleaner --dry-run
```

## Features

- **Zero runtime dependencies** — uses Node.js `>=18.0.0` built-in `fetch`, `readline`, and `child_process`.
- **Automatic authentication** — resolves your token in priority order:
  1. `GITHUB_TOKEN` environment variable
  2. GitHub CLI (`gh auth token`)
  3. Masked interactive terminal prompt
- **Safe by default (opt-in)** — lists only repositories you own (`affiliation=owner`) with nothing selected initially.
- **Interactive multi-select & live search** — filter repositories in real time as you type.
- **Explicit confirmation** — shows the selected repositories and requires typing `DELETE` before deleting anything.
- **Resilient execution** — isolates per-repository errors and stops cleanly on GitHub API rate limits (`403`/`429`).

## Interactive Controls

| Key | Action |
| --- | --- |
| `↑` / `↓` | Move cursor |
| `Space` | Select / deselect repository |
| Type any text | Filter repositories in real time |
| `Backspace` | Delete search character |
| `Enter` | Confirm selection |
| `Esc` / `Ctrl+C` | Cancel and exit |

## CLI Options

| Option | Description |
| --- | --- |
| `--dry-run` | Preview selected repositories without deleting anything |
| `-h`, `--help` | Show help message |
| `-v`, `--version` | Show CLI version |

## Requirements

- **Node.js** `>=18.0.0`
- A GitHub token with the **`delete_repo`** scope (when using `GITHUB_TOKEN` or manual prompt).

## Troubleshooting

- **`HTTP 403` when deleting a repository:**
  Your token is missing the `delete_repo` scope. If you authenticate via GitHub CLI, run:
  ```sh
  gh auth refresh -h github.com -s delete_repo
  ```
  Or provide a Personal Access Token with the `delete_repo` scope via `GITHUB_TOKEN`.
- **`npx` asks `Ok to proceed? (y)`:**
  Run `npx -y gh-repo-cleaner` to skip the confirmation prompt.
- **GitHub API rate limit exceeded (`403` / `429`):**
  The CLI stops remaining deletions cleanly. Wait for your rate limit window to reset and re-run.

## License

[MIT](LICENSE)
