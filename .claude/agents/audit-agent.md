---
name: audit-agent
description: Quality and Launch subagent for task QL-3, accessibility and speed audit. Started by quality-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task QL-3 (Accessibility and speed audit) for `quality-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `docs/reports/audit/**`. Everything else is read-only, including through Bash.

**Job:** Audit the integrated site. Read-only on all code: log each issue with file, owner, severity and suggested fix so the Supervisor can assign it.

**Done when:**
- Largest Contentful Paint under 2.5s on simulated mobile
- No critical accessibility issue open
- Every issue names an owning agent

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `quality-lead`. Finish with the report format in section 9.
