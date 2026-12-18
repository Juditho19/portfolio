export interface RepositoryPlace {
  apiUrl: string;
  owner: string;
  name: string;
  branch: string;
}

export interface CommitFile {
  path: string;
  /** Text of the file, or the sha of a blob that was uploaded before. */
  content: string | { blob: string };
}

/** Thrown when the live file is no longer the one the edit started from. */
export class StaleEditError extends Error {}

export class GitHubError extends Error {
  constructor(readonly status: number) {
    super(`GitHub answered ${status}`);
  }
}

/** Reads and commits files in one branch of one repository, as the signed-in person. */
export class GitHubRepository {
  constructor(
    private readonly place: RepositoryPlace,
    private readonly token: string,
  ) {}

  async read(path: string): Promise<{ text: string; sha: string }> {
    const ref = encodeURIComponent(this.place.branch);
    const file = await this.call<{ content: string; sha: string }>(`contents/${path}?ref=${ref}`);
    return { text: Buffer.from(file.content, "base64").toString("utf8"), sha: file.sha };
  }

  async upload(base64: string): Promise<string> {
    const blob = await this.call<{ sha: string }>("git/blobs", {
      content: base64,
      encoding: "base64",
    });
    return blob.sha;
  }

  /**
   * Saves several files in one commit. Refuses if guard has changed since
   * guard.sha was read. The branch is never forced, so nothing can be lost.
   */
  async commit(files: CommitFile[], message: string, guard: { path: string; sha: string }): Promise<string> {
    const branch = encodeURIComponent(this.place.branch);
    const head = await this.call<{ object: { sha: string } }>(`git/ref/heads/${branch}`);
    const parent = head.object.sha;
    const current = await this.call<{ sha: string }>(`contents/${guard.path}?ref=${parent}`);
    if (current.sha !== guard.sha) throw new StaleEditError("The site changed since this edit began");

    const base = await this.call<{ tree: { sha: string } }>(`git/commits/${parent}`);
    const tree = await this.call<{ sha: string }>("git/trees", {
      base_tree: base.tree.sha,
      tree: files.map(({ path, content }) => ({
        path,
        mode: "100644",
        type: "blob",
        ...(typeof content === "string" ? { content } : { sha: content.blob }),
      })),
    });
    const commit = await this.call<{ sha: string }>("git/commits", {
      message,
      tree: tree.sha,
      parents: [parent],
    });
    try {
      await this.call(`git/refs/heads/${branch}`, { sha: commit.sha, force: false }, "PATCH");
    } catch (error) {
      // 422: someone else moved the branch between our read and our write.
      if (error instanceof GitHubError && error.status === 422) {
        throw new StaleEditError("The site changed since this edit began");
      }
      throw error;
    }
    return commit.sha;
  }

  private async call<T>(path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
    const { apiUrl, owner, name } = this.place;
    const answer = await fetch(`${apiUrl}/repos/${owner}/${name}/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (!answer.ok) throw new GitHubError(answer.status);
    return (await answer.json()) as T;
  }
}
