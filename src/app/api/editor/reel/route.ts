import { PictureStore } from "@/modules/storage";
import { openReel } from "@/modules/storage/reel";
import { forJudith, refuse } from "../server";

/** One part of a moving portrait. Only a complete reel of WebP frames is kept. */
export async function POST(request: Request) {
  return forJudith(request, async () => {
    const bytes = new Uint8Array(await request.arrayBuffer());
    try {
      openReel(bytes);
    } catch {
      return refuse(400, "These frames could not be used.");
    }
    try {
      return Response.json({ src: await new PictureStore().saveReel(Buffer.from(bytes)) });
    } catch (error) {
      console.error("Reel upload failed:", error instanceof Error ? error.message : error);
      return refuse(502, "The frames could not be saved. Try again.");
    }
  });
}
