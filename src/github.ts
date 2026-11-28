const BASE_URL = "https://api.github.com";

export interface GitHubUser {
  login: string;
}

export interface GitHubRepo {
  name: string;
  private?: boolean;
  fork?: boolean;
  stargazers_count?: number;
  updated_at?: string;
}

export type FetchLike = (
  input: string,
  init?: RequestInit
) => Promise<{
  ok: boolean;
  status: number;
  statusText: string;
  headers?: { get(name: string): string | null };
  json(): Promise<unknown>;
}>;

function buildHeaders(token: string): Record<string, string> {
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

export async function fetchAuthenticatedUser(
  token: string,
  fetchFn: FetchLike = fetch
): Promise<GitHubUser> {
  const res = await fetchFn(`${BASE_URL}/user`, {
    headers: buildHeaders(token),
  });

  if (!res.ok) {
    throw new Error(`Authentication failed (${res.status} ${res.statusText}). Check your token.`);
  }

  return (await res.json()) as GitHubUser;
}

export async function fetchOwnedRepositories(
  token: string,
  fetchFn: FetchLike = fetch
): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = [];
  let page = 1;

  while (true) {
    const url = `${BASE_URL}/user/repos?affiliation=owner&per_page=100&page=${page}`;
    const res = await fetchFn(url, { headers: buildHeaders(token) });

    if (res.status === 429 || (res.status === 403 && res.headers?.get("x-ratelimit-remaining") === "0")) {
      throw new RateLimitError();
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch repositories (${res.status} ${res.statusText}).`);
    }

    const batch = (await res.json()) as GitHubRepo[];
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

export async function deleteRepository(
  owner: string,
  repoName: string,
  token: string,
  fetchFn: FetchLike = fetch
): Promise<void> {
  const res = await fetchFn(`${BASE_URL}/repos/${owner}/${repoName}`, {
    method: "DELETE",
    headers: buildHeaders(token),
  });

  if (res.status === 429 || (res.status === 403 && res.headers?.get("x-ratelimit-remaining") === "0")) {
    throw new RateLimitError();
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
}
