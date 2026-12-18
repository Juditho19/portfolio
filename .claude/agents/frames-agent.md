---
name: frames-agent
description: Hero and Motion subagent for task HM-1, cut out and compress the 97 frames. Started by hero-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task HM-1 (Cut out and compress the 97 frames) for `hero-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `scripts/frames/**`, `public/frames/**`. Everything else is read-only, including through Bash.

**Job:** Unzip `source-assets/*.zip` to a temporary folder outside the project. Cut out SIX test frames first (1, 18, 35, 64, 76, 97) and return them on burgundy for approval before processing the rest. The hat is cut off by the left and right photo edges in many frames, so solve that edge in the test. Never alter the face, body or expression; only the background is removed.

**Done when:**
- Cut-out edge does not flicker between neighboring frames
- No palm leaf or bench visible through or around the hat
- Desktop set totals 6 MB or less, mobile set (every second frame) 2.5 MB or less
- `public/frames/manifest.json` matches `FrameManifest`

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `hero-lead`. Finish with the report format in section 9.
