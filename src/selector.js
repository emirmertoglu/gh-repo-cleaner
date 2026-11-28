/**
 * Filter repositories by case-insensitive substring match on name.
 * @param {Array<{ name: string }>} repos
 * @param {string} query
 */
export function filterRepos(repos, query) {
  const q = query.trim().toLowerCase();
  if (!q) return repos;
  return repos.filter((r) => r.name.toLowerCase().includes(q));
}

/**
 * Format a single repository line with metadata badges.
 * @param {{ name: string, private?: boolean, fork?: boolean, stargazers_count?: number, updated_at?: string }} repo
 */
export function formatRepoLabel(repo) {
  const badges = [];
  if (repo.private) badges.push("[private]");
  if (repo.fork) badges.push("[fork]");
  if (typeof repo.stargazers_count === "number" && repo.stargazers_count > 0) {
    badges.push(`★ ${repo.stargazers_count}`);
  }
  if (repo.updated_at) {
    badges.push(repo.updated_at.slice(0, 10));
  }
  return badges.length > 0 ? `${repo.name}  (${badges.join(" ")})` : repo.name;
}

/**
 * Toggle a repository name in the selected Set.
 * @param {Set<string>} selected
 * @param {string} name
 */
export function toggleSelection(selected, name) {
  if (selected.has(name)) {
    selected.delete(name);
  } else {
    selected.add(name);
  }
  return selected;
}

/**
 * Interactive raw-mode terminal multi-select UI.
 * Opt-in: nothing is selected by default.
 * @param {Array<{ name: string, private?: boolean, fork?: boolean, stargazers_count?: number, updated_at?: string }>} repos
 * @returns {Promise<Array<{ name: string }>>}
 */
export function selectRepositories(repos) {
  if (!process.stdin.isTTY) {
    throw new Error("Interactive selection requires a TTY terminal.");
  }

  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    const selected = new Set();
    let query = "";
    let cursor = 0;
    let renderedLines = 0;

    const maxVisible = Math.min(15, Math.max(5, (stdout.rows || 24) - 6));

    const render = () => {
      if (renderedLines > 0) {
        stdout.write(`\x1b[${renderedLines}A\x1b[0J`);
      }

      const filtered = filterRepos(repos, query);
      if (cursor >= filtered.length) {
        cursor = Math.max(0, filtered.length - 1);
      }

      const start = Math.max(0, Math.min(cursor - Math.floor(maxVisible / 2), filtered.length - maxVisible));
      const slice = filtered.slice(start, start + maxVisible);

      const lines = [
        `Select repositories to DELETE (↑/↓ move, Space toggle, Enter confirm, type to search, Esc/Ctrl+C cancel):`,
        `Search: ${query || "(type to filter)"}  |  Selected: ${selected.size}/${repos.length}`,
        "",
      ];

      if (slice.length === 0) {
        lines.push("  (no matching repositories)");
      } else {
        slice.forEach((repo, idx) => {
          const actualIdx = start + idx;
          const isCursor = actualIdx === cursor;
          const isSelected = selected.has(repo.name);
          const pointer = isCursor ? ">" : " ";
          const check = isSelected ? "[x]" : "[ ]";
          lines.push(`${pointer} ${check} ${formatRepoLabel(repo)}`);
        });
      }

      stdout.write(lines.join("\n") + "\n");
      renderedLines = lines.length;
    };

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
    };

    const onData = (key) => {
      const filtered = filterRepos(repos, query);

      if (key === "\u0003" || key === "\x1b") {
        cleanup();
        resolve([]);
        return;
      }

      if (key === "\r" || key === "\n") {
        cleanup();
        resolve(repos.filter((r) => selected.has(r.name)));
        return;
      }

      if (key === "\x1b[A") {
        cursor = Math.max(0, cursor - 1);
      } else if (key === "\x1b[B") {
        cursor = Math.min(Math.max(0, filtered.length - 1), cursor + 1);
      } else if (key === " ") {
        const current = filtered[cursor];
        if (current) toggleSelection(selected, current.name);
      } else if (key === "\u007f" || key === "\b") {
        query = query.slice(0, -1);
        cursor = 0;
      } else if (key.length === 1 && key >= " " && key <= "~") {
        query += key;
        cursor = 0;
      }

      render();
    };

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
    render();
  });
}
