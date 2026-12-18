---
name: scroll-agent
description: Hero and Motion subagent for task HM-2, scroll engine classes. Started by hero-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task HM-2 (Scroll engine classes) for `hero-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/modules/scroll/**`. Everything else is read-only, including through Bash.

**Job:** Build FrameLoader, FrameRenderer, ScrollTimeline and HeroSequence to the contracts in PLAN.md section 5. Pure TypeScript classes with no React import. Develop against a generated numbered placeholder sequence, so you never wait for frames-agent.

**Done when:**
- Scrolling backward plays the sequence backward
- A frame that has not loaded shows the nearest loaded one, never a blank
- `destroy()` removes every listener and animation frame
- Drawing happens only when the frame index changes

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `hero-lead`. Finish with the report format in section 9.
