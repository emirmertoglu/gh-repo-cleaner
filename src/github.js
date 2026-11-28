const BASE_URL = "https://api.github.com";

function buildHeaders(token) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "gh-repo-cleaner",
  };
}

export class RateLimitError extends Error {
  constructor(message = "GitHub API rate limit exceeded.") {
    super(message);
    this.name = "RateLimitError";
  }
}

/**
 * Fetch the authenticated user's profile.
 * @param {string} token
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<{ login: string }>}
 */
export async function fetchAuthenticatedUser(token, fetchFn = fetch) {
  const res = await fetchFn(`${BASE_URL}/user`, {
    headers: buildHeaders(token),
  });

  if (!res.ok) {
    throw new Error(`Authentication failed (${res.status} ${res.statusText}). Check your token.`);
  }

  return res.json();
}

/**
 * Fetch all repositories owned by the authenticated user (paginated).
 * @param {string} token
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<Array<{ name: string, private: boolean, fork: boolean, stargazers_count: number, updated_at: string }>>}
 */
export async function fetchOwnedRepositories(token, fetchFn = fetch) {
  const repos = [];
  let page = 1;

  while (true) {
    const url = `${BASE_URL}/user/repos?affiliation=owner&per_page=100&page=${page}`;
    const res = await fetchFn(url, { headers: buildHeaders(token) });

    if (res.status === 429 || (res.status === 403 && res.headers?.get?.("x-ratelimit-remaining") === "0")) {
      throw new RateLimitError();
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch repositories (${res.status} ${res.statusText}).`);
    }

    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }

    repos.push(...batch);
    if (batch.length < 100) {
      break;
    }
    page++;
  }

  return repos;
}

/**
 * Delete a single repository.
 * Throws RateLimitError on 403/429 rate-limit responses.
 * @param {string} owner
 * @param {string} repoName
 * @param {string} token
 * @param {typeof fetch} [fetchFn]
 */
export async function deleteRepository(owner, repoName, token, fetchFn = fetch) {
  const res = await fetchFn(`${BASE_URL}/repos/${owner}/${repoName}`, {
    method: "DELETE",
    headers: buildHeaders(token),
  });

  if (res.status === 429 || (res.status === 403 && res.headers?.get?.("x-ratelimit-remaining") === "0")) {
    throw new RateLimitError();
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
}
