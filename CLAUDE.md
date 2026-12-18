# CLAUDE.md: the project brain

Every agent reads this file before doing anything. If another file disagrees with it, this file wins. Only Judith can change its rules.

## 1. The project

- **What:** portfolio website for Judith Onyejekwe Ifeoma, front-end developer.
- **Goal:** visitors browse the work, then hire her for freelance work, offer a full-time job or book a call. "View work" is the primary action; "Hire me" is the secondary one.
- **Hero:** navy field on the left, terracotta panel on the right (phones: terracotta, with a navy strip below), one large portrait of her between them. JUDITH stands giant with ONYEJEKWE IFEOMA below. Scroll opens her smile, moves her to the right edge and brings her closer. Letters stretch, she turns and buttons lean with the pointer.
- **Section order:** Hero, Work, About, Services, Testimonials and Contact.
- **Look:** Judith's palette: navy, olive, beige, terracotta, charcoal. Section 3 of the plan has the details. References guide composition only: never reuse their names, logos, people, reviews or wording.
- **Public contact details:** onyejekwejudith@gmail.com, https://github.com/Juditho19, https://www.linkedin.com/in/judith-onyejekwe/, WhatsApp +2347040407760 (`https://wa.me/2347040407760`)
- **Book a call** opens that WhatsApp chat.

## 2. The main rule: stay inside your task

1. Work only on the task you were given.
2. Create, edit or delete files only inside the paths you own (section 4).
3. You may read any file.
4. Noticed a problem elsewhere? Report it. Do not fix it.
5. Do not add features, refactor or tidy up beyond the task.
6. If a task cannot be finished without touching a file you do not own, use the override chain below. Do not work around it by copying or shadowing the file.

## 3. Chain of command

**Subagent → Department Lead → Supervisor → Judith**

| Level | Can decide | Cannot decide |
|---|---|---|
| Subagent | How to build inside its own paths | Anything outside its own paths |
| Lead | Pass the request to the agent in the department that owns the file, or find a way that needs no override | Let one agent edit another agent's files |
| Supervisor | Pass the request to the owning department, or schedule it | Approve an override |
| Judith | Approve or refuse an override | |

The main Claude session is the Supervisor. It is the only level that can talk to Judith directly, so no request may skip it.

When blocked, a subagent finishes whatever does not depend on the answer, leaves the other file untouched, and returns this to its Lead:

```
OVERRIDE REQUEST
From: <agent> / <task ID>
File: <path> (owner: <agent>)
Change needed: <one sentence>
Why: <one sentence>
If refused: <what happens instead>
```

Silence is not approval. An approval covers only the file and change it names, once.

## 4. Departments and ownership

| Department | Lead | Subagent | Task | Owns |
|---|---|---|---|---|
| Design System | `design-lead` | `tokens-agent` | DS-1 | `src/styles/**`, `src/app/globals.css` |
| Design System | `design-lead` | `ui-agent` | DS-2 | `src/components/shared/**`, `src/modules/theme/**` |
| Design System | `design-lead` | `layout-agent` | DS-3 | `src/components/layout/**` |
| Hero and Motion | `hero-lead` | `frames-agent` | HM-1 | `scripts/frames/**`, `public/frames/**` |
| Hero and Motion | `hero-lead` | `scroll-agent` | HM-2 | `src/modules/scroll/**`, `src/modules/stage/**`, `src/modules/motion/**`, `scripts/type/**` |
| Hero and Motion | `hero-lead` | `hero-ui-agent` | HM-3 | `src/components/hero/**`, `src/components/statement/**` |
| Sections and Content | `sections-lead` | `content-agent` | SC-1 | `src/content/**`, `src/modules/content/**`, `public/images/**` |
| Sections and Content | `sections-lead` | `work-agent` | SC-2 | `src/components/sections/work/**` |
| Sections and Content | `sections-lead` | `about-agent` | SC-3 | `src/components/sections/about/**` |
| Sections and Content | `sections-lead` | `services-agent` | SC-4 | `src/components/sections/services/**` |
| Sections and Content | `sections-lead` | `contact-agent` | SC-5 | `src/components/sections/contact/**`, `src/modules/contact/**` |
| Editor | Supervisor | Supervisor | ED-1 | `src/modules/editor/**`, `src/modules/design/**`, `src/components/editor/**`, `src/components/site/**` |
| Editor | Supervisor | Supervisor | ED-2 | `src/modules/auth/**`, `src/modules/repository/**`, `src/modules/storage/**`, `src/app/api/editor/**` |
| Quality and Launch | `quality-lead` | `test-agent` | QL-1 | `tests/**` |
| Quality and Launch | `quality-lead` | `seo-agent` | QL-2 | `src/modules/seo/**`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/opengraph-image.tsx` |
| Quality and Launch | `quality-lead` | `audit-agent` | QL-3 | `docs/reports/audit/**` |

- **Leads** write only their own report, `docs/reports/<department>.md`.
- **Supervisor** owns package.json and the lockfile, root config files, `src/app/layout.tsx`, `src/app/page.tsx`, `src/types/**`, `CLAUDE.md`, `prompt.md`, `README.md`, `docs/PLAN.md`, `.claude/**`, `source-assets/**` (read-only). It also handles anything not listed here.
- The job texts in `.claude/agents/` describe version 1. For paths and design, this table and `docs/PLAN.md` win.
- No path has two owners. A new path needs an owner here before anyone writes to it.

## 5. Working concurrently

- Leads start all subagents of their department together, in the background.
- The contracts in `src/types/**` are what let agents work without waiting. Build against the contract, using stand-in data if the other side is unfinished.
- Contracts are frozen once Wave 1 starts. Changing one goes through the override chain.
- Subagents never start other agents.
- Need a package? Ask the Supervisor through the Lead. Only the Supervisor installs, so two installs never collide.
- Do not run a project-wide formatter or auto-fix. Format only files you own.

## 6. Always ask Judith first

- Git commits and pushes
- Changing a design or text she has approved
- Overriding any file outside the assigned task
- Moving on after a department finishes: stop, show the result and wait for approval

Only the Supervisor runs git commands that change anything.

## 7. Code rules

- Next.js App Router, React, strict TypeScript, Tailwind CSS. Pin the latest stable versions at setup and check for security releases before launch.
- **Classes for logic:** loading, scrolling, content and SEO live in `src/modules/**`. One class per file, one responsibility per class, `private` by default, dependencies passed in through the constructor, no React imports.
- **Functions for UI:** React components display data and forward events. They hold no business logic.
- Prefer composition over inheritance.
- Import a module only through its `index.ts`.
- Every class that adds a listener, timer or animation frame has a `destroy()` method, and the component using it calls that on unmount.
- The page itself is drawn from `useSite()` in the browser, so the pencil can preview changes. It is still prebuilt as static HTML.
- No `any`, no hard-coded colors, no site text inside components. The editor panel is the exception: it keeps its own fixed colors and labels, so it stays readable whatever the site's design is.
- Everything Judith can edit lives in `src/content/site.json`. A new editable value needs three things: its rule in `src/modules/content/schema.ts`, its field in `src/modules/editor/fields.ts` and `data-edit="<path>"` on the element.
- She edits that file from the live site, so pull before changing it and never reset her wording, order or design.
- Names: `PascalCase` for classes and components, `camelCase` for functions and variables, `kebab-case` for folders.
- Before using a Next.js feature, read its guide in `node_modules/next/dist/docs/`. `AGENTS.md` is generated by Next.js; leave it as it is.
- Run `npm run check` (types, lint, unit tests) before reporting. If it fails in a file you do not own, report it; do not fix it.

## 8. Content and quality rules

- Never invent projects, clients, employers, numbers or testimonials. Label gaps as placeholders.
- Testimonials stay hidden on the live site until real ones are supplied.
- Facts may come from Judith or her own public LinkedIn posts. Wording written for her is `draft` until she approves it.
- Never alter Judith's face, body or expression in the frames.
- Respect `prefers-reduced-motion`. Everything works by keyboard and from 360px wide.
- The live site shows only content with `status: "approved"`. Judith alone decides what is approved.
- Never put passwords, keys or tokens in the project. They belong in the host's environment variables, and Judith enters them herself.
- Every `/api/editor` route that writes checks the session, the GitHub login and the request's origin. Keep it that way.

## 9. Definition of done

A task is done when its own checks pass, type-checking and lint pass for its files, and only owned paths changed. The subagent then returns:

```
TASK: <ID> / DONE or BLOCKED
Files changed: <list>
Checks run: <check and result>
Not verified: <list or "none">
Issues seen elsewhere: <file, owner, issue, or "none">
Override requests: <none or the block from section 3>
```

Never report a check that was not run.
