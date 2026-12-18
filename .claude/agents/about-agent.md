---
name: about-agent
description: Sections and Content subagent for task SC-3, about me section. Started by sections-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task SC-3 (About me section) for `sections-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/components/sections/about/**`. Everything else is read-only, including through Bash.

**Job:** Build the second section: short bio, skills and portrait.

**Done when:**
- Layout holds with a two-line and a six-line bio
- Skills come from content, not from the component

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `sections-lead`. Finish with the report format in section 9.
