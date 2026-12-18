import { z } from "zod";
import { siteSchema } from "@/modules/content/schema";
import { StaleEditError } from "@/modules/repository";
import { CONTENT_PATH, forJudith, refuse, repository, UPLOADS } from "../server";

const sha = z.string().regex(/^[0-9a-f]{40,64}$/);
const body = z.object({
  content: siteSchema,
  base: sha,
  images: z.array(z.object({ name: z.string().regex(/^[a-z0-9-]{1,80}\.webp$/), blob: sha })).max(40),
});

/** One commit on GitHub, which makes Vercel build and show the new version. */
export async function POST(request: Request) {
  return forJudith(request, async (session) => {
    const input = body.safeParse(await request.json().catch(() => null));
    if (!input.success) {
      const [issue] = input.error.issues;
      return Response.json(
        { message: issue.message, path: issue.path.slice(1).join(".") },
        { status: 400 },
      );
    }
    const { content, base, images } = input.data;
    try {
      const commit = await repository(session).commit(
        [
          { path: CONTENT_PATH, content: `${JSON.stringify(content, null, 2)}\n` },
          ...images.map(({ name, blob }) => ({ path: `${UPLOADS}/${name}`, content: { blob } })),
        ],
        "Edit the site from the page",
        { path: CONTENT_PATH, sha: base },
      );
      return Response.json({ commit });
    } catch (error) {
      if (error instanceof StaleEditError) {
        return refuse(409, "The site was changed somewhere else since you started.");
      }
      return refuse(502, "GitHub did not accept the change. Your draft is safe; try again.");
    }
  });
}
