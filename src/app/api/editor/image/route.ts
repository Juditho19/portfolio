import { z } from "zod";
import { PictureStore } from "@/modules/storage";
import { forJudith, refuse } from "../server";

/** Vercel takes at most 4.5 MB a request; the browser shrinks pictures far below that. */
const body = z.object({ data: z.string().max(4_000_000).regex(/^[A-Za-z0-9+/]+=*$/) });

const isWebp = (bytes: Buffer) =>
  bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP";

export async function POST(request: Request) {
  return forJudith(request, async () => {
    const input = body.safeParse(await request.json().catch(() => null));
    const bytes = Buffer.from(input.data?.data ?? "", "base64");
    if (!isWebp(bytes)) return refuse(400, "This picture could not be used.");
    try {
      return Response.json({ src: await new PictureStore().save(bytes) });
    } catch (error) {
      console.error("Picture upload failed:", error instanceof Error ? error.message : error);
      return refuse(502, "The picture could not be saved. Your draft is safe; try again.");
    }
  });
}
