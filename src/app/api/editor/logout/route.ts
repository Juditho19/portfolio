import { cookies } from "next/headers";
import { forJudith, HINT_COOKIE, SESSION_COOKIE } from "../server";

export async function POST(request: Request) {
  return forJudith(request, async () => {
    const jar = await cookies();
    jar.delete(SESSION_COOKIE);
    jar.delete(HINT_COOKIE);
    return Response.json({ ok: true });
  });
}
