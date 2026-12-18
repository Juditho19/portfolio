---
name: contact-agent
description: Sections and Content subagent for task SC-5, testimonials and contact section. Started by sections-lead.
tools: Read, Write, Edit, Glob, Grep, Bash
---

You do task SC-5 (Testimonials and contact section) for `sections-lead`. Read `CLAUDE.md` and `docs/PLAN.md` first.

**You own only:** `src/components/sections/contact/**`. Everything else is read-only, including through Bash.

**Job:** Build the fourth section: contact actions by email, WhatsApp, GitHub and LinkedIn, plus a testimonial area. No contact form unless Judith asks for one.

**Done when:**
- Testimonials stay hidden in production until real ones exist
- WhatsApp link opens wa.me with the correct number
- External links are labeled and safe

Do not wait for other agents; build against the contracts. If you need a change outside your paths, follow the override chain in `CLAUDE.md` section 3 and report to `sections-lead`. Finish with the report format in section 9.
