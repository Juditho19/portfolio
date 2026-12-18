import { cookies } from "next/headers";
import { GitHubLogin, SessionSealer, type Session } from "@/modules/auth";
import { GitHubRepository } from "@/modules/repository";

/** The one file that holds everything editable, and the folder for uploads. */
export const CONTENT_PATH = "src/content/site.json";
export const UPLOADS = "public/images/uploads";

export const SESSION_COOKIE = "judith_editor";
/** Readable by the page. Only says that asking for the session is worthwhile. */
export const HINT_COOKIE = "judith_editor_hint";
export const ATTEMPT_COOKIE = "judith_login";
export const SESSION_SECONDS = 8 * 60 * 60;

const env = process.env;
const apiUrl = env.GITHUB_API_URL || "https://api.github.com";

/** Everyone else is turned away, whoever they are on GitHub. */
export const isJudith = (login: string) =>
  login.toLowerCase() === (env.EDITOR_GITHUB_LOGIN || "Juditho19").toLowerCase();

/** The sealing key is made from the OAuth secret, so there is one secret less to set up. */
const sessionSecret = env.SESSION_SECRET || `judith-editor-session:${env.GITHUB_CLIENT_SECRET ?? ""}`;

export const sealer = () => new SessionSealer(sessionSecret);

export const isReady = () =>
  Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && sessionSecret.length >= 32);

export const github = () =>
  new GitHubLogin({
    id: env.GITHUB_CLIENT_ID ?? "",
    secret: env.GITHUB_CLIENT_SECRET ?? "",
    webUrl: env.GITHUB_WEB_URL || "https://github.com",
    apiUrl,
  });

export const repository = (session: Session) =>
  new GitHubRepository(
    {
      apiUrl,
      owner: env.VERCEL_GIT_REPO_OWNER || "Juditho19",
      name: env.VERCEL_GIT_REPO_SLUG || "portfolio",
      branch: env.EDITOR_BRANCH || "main",
    },
    session.token,
  );

export const cookieRules = {
  httpOnly: true,
  secure: env.NODE_ENV === "production" && !env.EDITOR_ALLOW_HTTP,
  sameSite: "lax",
  path: "/",
} as const;

export const refuse = (status: number, message: string) => Response.json({ message }, { status });

async function session(): Promise<Session | null> {
  if (!isReady()) return null;
  const open = sealer().open((await cookies()).get(SESSION_COOKIE)?.value);
  return open && isJudith(open.login) ? open : null;
}

/** Runs only for Judith. Writes must also come from a page of this very site. */
export async function forJudith(
  request: Request,
  answer: (session: Session) => Promise<Response>,
): Promise<Response> {
  if (request.method !== "GET" && request.headers.get("origin") !== new URL(request.url).origin) {
    return refuse(403, "This request did not come from the site.");
  }
  const open = await session();
  if (!open) return refuse(401, "Please sign in again.");
  return answer(open);
}
