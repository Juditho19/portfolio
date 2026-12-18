import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { ATTEMPT_COOKIE, cookieRules, github, isReady } from "../server";

export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  if (!isReady()) return NextResponse.redirect(`${origin}/?editor=setup`);
  const attempt = github().begin(`${origin}/api/editor/callback`);
  (await cookies()).set(ATTEMPT_COOKIE, `${attempt.state}.${attempt.verifier}`, {
    ...cookieRules,
    maxAge: 600,
  });
  return NextResponse.redirect(attempt.url);
}
