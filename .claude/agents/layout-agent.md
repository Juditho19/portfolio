---
name: layout-agent
description: Design System subagent for task DS-3, header, menu and footer. Started by design-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task DS-3 (Header, menu and footer) for `design-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/components/layout/**`. Everything else is read-only, including through Bash.

**Job:** Build the header with Judith's name as a wordmark, the nav, an accessible mobile menu and the footer. Read links from the content service.

**Done when:**
- Menu works by keyboard, traps focus while open and closes on Escape
- Header stays readable over burgundy and over cream
- A skip-to-content link exists

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `design-lead`. Finish with the report format in section 9.
