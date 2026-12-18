import { z } from "zod";
import { forJudith, refuse, repository } from "../server";

/** Vercel takes at most 4.5 MB a request; the browser shrinks pictures far below that. */
const body = z.object({ data: z.string().max(4_000_000).regex(/^[A-Za-z0-9+/]+=*$/) });

const isWebp = (bytes: Buffer) =>
  bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP";

export async function POST(request: Request) {
  return forJudith(request, async (session) => {
    const input = body.safeParse(await request.json().catch(() => null));
    if (!input.success || !isWebp(Buffer.from(input.data.data.slice(0, 64), "base64"))) {
      return refuse(400, "This picture could not be used.");
    }
    try {
      return Response.json({ blob: await repository(session).upload(input.data.data) });
    } catch {
      return refuse(502, "The picture could not be saved to GitHub. Try again.");
    }
  });
}
