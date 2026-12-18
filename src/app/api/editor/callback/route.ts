import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  ATTEMPT_COOKIE, cookieRules, github, HINT_COOKIE, isJudith, isReady, sealer, SESSION_COOKIE,
  SESSION_SECONDS,
} from "../server";

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** GitHub sends the browser here. Only a sign-in that began on this site, by Judith, gets in. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const jar = await cookies();
  const [state = "", verifier = ""] = (jar.get(ATTEMPT_COOKIE)?.value ?? "").split(".");
  jar.delete(ATTEMPT_COOKIE);

  const code = searchParams.get("code");
  if (!isReady() || !code || !state || !same(state, searchParams.get("state") ?? "")) {
    return NextResponse.redirect(`${origin}/?editor=failed`);
  }
  try {
    const { login, token } = await github().finish(code, verifier, `${origin}/api/editor/callback`);
    if (!isJudith(login)) return NextResponse.redirect(`${origin}/?editor=refused`);
    const expires = Date.now() + SESSION_SECONDS * 1000;
    jar.set(SESSION_COOKIE, sealer().seal({ login, token, expires }), {
      ...cookieRules,
      maxAge: SESSION_SECONDS,
    });
    jar.set(HINT_COOKIE, "1", { ...cookieRules, httpOnly: false, maxAge: SESSION_SECONDS });
    return NextResponse.redirect(`${origin}/`);
  } catch {
    return NextResponse.redirect(`${origin}/?editor=failed`);
  }
}
