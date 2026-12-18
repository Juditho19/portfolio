import { siteSchema } from "@/modules/content/schema";
import { CONTENT_PATH, forJudith, refuse, repository } from "../server";

/** The newest saved content, which can be ahead of the page while Vercel is still building. */
export async function GET(request: Request) {
  return forJudith(request, async (session) => {
    try {
      const { text, sha } = await repository(session).read(CONTENT_PATH);
      const content = siteSchema.safeParse(JSON.parse(text));
      if (!content.success) return refuse(409, "The content file on GitHub is broken. Restore an earlier version there.");
      return Response.json({ content: content.data, base: sha });
    } catch {
      return refuse(502, "GitHub could not be reached. Try again in a moment.");
    }
  });
}
