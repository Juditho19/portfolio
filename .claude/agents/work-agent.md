---
name: work-agent
description: Sections and Content subagent for task SC-2, work and projects section. Started by sections-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task SC-2 (Work and projects section) for `sections-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/components/sections/work/**`. Everything else is read-only, including through Bash.

**Job:** Build the first section after the hero: project cards with image, role, stack, live link and code link.

**Done when:**
- Layout holds with 1, 3 and 8 projects
- Links without a URL are not rendered
- Images have descriptive alt text and fixed dimensions

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `sections-lead`. Finish with the report format in section 9.
