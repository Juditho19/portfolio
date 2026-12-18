import { createHash, randomBytes } from "node:crypto";

export interface GitHubApp {
  id: string;
  secret: string;
  webUrl: string;
  apiUrl: string;
}

export interface LoginAttempt {
  /** Where to send the browser. */
  url: string;
  /** Kept in a cookie, and compared when GitHub sends the browser back. */
  state: string;
  verifier: string;
}

/** Signs one person in with GitHub's own page. This site never sees a password. */
export class GitHubLogin {
  constructor(private readonly app: GitHubApp) {}

  begin(returnTo: string): LoginAttempt {
    const state = randomBytes(24).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const url = new URL("/login/oauth/authorize", this.app.webUrl);
    url.search = new URLSearchParams({
      client_id: this.app.id,
      redirect_uri: returnTo,
      // The narrowest scope of this kind of app that can save to a public repository.
      scope: "public_repo",
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      allow_signup: "false",
    }).toString();
    return { url: url.href, state, verifier };
  }

  async finish(code: string, verifier: string, returnTo: string): Promise<{ login: string; token: string }> {
    const answer = await fetch(new URL("/login/oauth/access_token", this.app.webUrl), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: this.app.id,
        client_secret: this.app.secret,
        code,
        redirect_uri: returnTo,
        code_verifier: verifier,
      }),
      cache: "no-store",
    });
    const { access_token: token } = (await answer.json()) as { access_token?: string };
    if (!token) throw new Error("GitHub did not accept the sign-in");

    const person = await fetch(new URL("/user", this.app.apiUrl), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (!person.ok) throw new Error("GitHub did not say who signed in");
    const { login } = (await person.json()) as { login: string };
    return { login, token };
  }
}
