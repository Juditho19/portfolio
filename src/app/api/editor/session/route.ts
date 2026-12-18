import { forJudith } from "../server";

export async function GET(request: Request) {
  return forJudith(request, async ({ login }) => Response.json({ login }));
}
