import { connection } from "next/server";

/** Which commit this page was built from, so the editor knows when an edit is live. */
export async function GET() {
  await connection();
  return Response.json({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null });
}
