---
name: content-agent
description: Sections and Content subagent for task SC-1, all site text and the content service. Started by sections-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task SC-1 (All site text and the content service) for `sections-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/content/**`, `src/modules/content/**`, `public/images/**`. Everything else is read-only, including through Bash.

**Job:** Build ContentService and the typed content files. Use only text and facts Judith supplied. Mark every gap with `status: "placeholder"`.

**Done when:**
- No invented client, employer, number, project or testimonial
- Every item passes its type
- Email, GitHub, LinkedIn and WhatsApp links match CLAUDE.md exactly

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `sections-lead`. Finish with the report format in section 9.
