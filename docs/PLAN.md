# Project plan

Status: **Waves 0 to 2 are built and the Wave 3 audit has run.** On 18 December 2026 Judith approved the remaining steps and wording in one go. Left to do: choose a host and go live.

Audit of version 2, production build: accessibility 100, best practices 100, SEO 100, performance 86 (simulated mobile, largest paint 1.6s). No accessibility violations at rest in any of the five colors. Not tested on real phones, Safari, Firefox or with a screen reader.

## 1. How the work runs

| Wave | What happens | Who | Ends with |
|---|---|---|---|
| 0 | Project setup, contracts, stub files | Supervisor | Judith approves the setup |
| 1 | All departments build at the same time | 4 leads, 13 subagents | Judith approves each department |
| 2 | Pieces joined into one page | Supervisor | Judith approves the full page |
| 3 | Accessibility and speed audit, fixes sent to owners | Quality and Launch | Judith approves launch |

Wave 0 and Wave 2 cannot run concurrently with the rest: agents need shared contracts before they split up, and the page can only be joined once its parts exist.

```
Judith
└── Supervisor (main Claude session)
    ├── design-lead     tokens-agent, ui-agent, layout-agent
    ├── hero-lead       frames-agent, scroll-agent, hero-ui-agent
    ├── sections-lead   content-agent, work-agent, about-agent, services-agent, contact-agent
    └── quality-lead    test-agent, seo-agent, audit-agent
```

## 2. The design (version 2)

Judith rated version 1 two out of ten on 18 December 2026 and asked for stronger color, type, motion and interaction. Her references: the Taste Skill guide (github.com/Leonxlnx/taste-skill), bagsgraphics.vercel.app for the living hero, a wellness page for Services and Contact, and glass cards for projects.

| Part | What happens |
|---|---|
| Hero | Version 3, chosen by Judith on 18 December 2026: the first layout, in navy and terracotta. One portrait, her name in letters that stretch near the pointer. Scroll opens her smile, moves her right and closer, then the stage folds into a card |
| Statement | Her own line about color. Five swatches repaint the whole page |
| Work | A glass card per project over the giant word. Cards tilt, catch light and page through screens. New entries in `site.ts` appear by themselves |
| About | She smiles as the pointer moves across |
| Services | Picture cards ride a dial that turns with the scroll |
| Contact | Her portrait in low sun. Choosing a topic writes the message |

**Photo limits:** the hat is cut off by the photo edge, so she always stands against a panel or screen edge. Frames are 1090px tall; keep her at or below about that size.

## 3. Design rules

- **Color:** Judith's swatch sheet of 18 December 2026: navy, olive, beige, terracotta, charcoal, two tones each. Her teal top disappears on navy or olive alone, so she stands on terracotta or sand when shown large. Tokens are in `src/styles/tokens.css`, the hero's two grounds in `src/modules/stage/StagePainter.ts`. Sections use roles (`--ground`, `--text`, `--pop`, `--field`, `--dusk`, `--glow`), never a fixed color, so the repaint works. `--dusk` stays dark in every theme.
- **Type:** League Gothic for the giant words only. Archivo for everything else; its width axis is the page's hover idea.
- **Motion:** every movement follows the scroll or the pointer. No endless loops. Color changes are hard-edged wipes, not blends. Reduced motion shows the finished page, standing still.
- **Avoid:** small labels above headings, gradients on text, glow, identical sections, invented facts.

## 4. Folder map

```
portfolio/
├── CLAUDE.md               project brain
├── prompt.md               reusable prompts
├── .claude/agents/         4 leads, 14 subagents
├── docs/                   plan, reports, reference image
├── source-assets/          original frames, never edited
├── scripts/frames/         cut-out and compression
├── public/frames/          web-ready frames
├── src/
│   ├── app/                routes and page assembly
│   ├── types/              contracts shared by all departments
│   ├── styles/             tokens and fonts
│   ├── modules/            OOP classes: stage, scroll, motion, theme, contact, content, seo, design, editor, auth, repository
│   ├── content/            site.json: all text, links, pictures, projects and design choices
│   └── components/         hero, statement, sections, layout, shared, site, editor
└── tests/
```

## 5. Contracts

Written in `src/types/`, which is now the only source. They freeze when Wave 1 starts.

| File | Covers |
|---|---|
| `common.ts` | `Destroyable`, `Status` |
| `frames.ts` | Frame manifest, loader, timeline |
| `stage.ts` | Hero state, pointer and stage |
| `content.ts` | All site content and `IContentService` |
| `ui.ts` | Props for the shared components |

`HeroStage` receives its loader, timeline, score, painter and pointer through its constructor, so each class can be built and tested alone. Every other module already has a working stub, marked with its owner, so agents can replace their own part without waiting for anyone.

## 6. Tasks

| ID | Task | Agent | Wave |
|---|---|---|---|
| DS-1 | Color, type, spacing and motion tokens | `tokens-agent` | 1 |
| DS-2 | Reusable buttons, cards, tags and headings | `ui-agent` | 1 |
| DS-3 | Header, menu and footer | `layout-agent` | 1 |
| HM-1 | Cut out and compress the 97 frames | `frames-agent` | 1 |
| HM-2 | Scroll engine classes | `scroll-agent` | 1 |
| HM-3 | Hero layout and changing text | `hero-ui-agent` | 1 |
| SC-1 | All site text and the content service | `content-agent` | 1 |
| SC-2 | Work and projects section | `work-agent` | 1 |
| SC-3 | About me section | `about-agent` | 1 |
| SC-4 | Services section | `services-agent` | 1 |
| SC-5 | Testimonials and contact section | `contact-agent` | 1 |
| QL-1 | Automated tests | `test-agent` | 1 |
| QL-2 | Search and sharing metadata | `seo-agent` | 1 |
| QL-3 | Accessibility and speed audit | `audit-agent` | 3 |

Full instructions and checks for each task are in `.claude/agents/`.

## 7. Answers and open items

**Settled**
- Name: Judith Onyejekwe Ifeoma
- Hero letters: JUDITH, with ONYEJEKWE IFEOMA below
- Booking: WhatsApp
- Project: https://optimal-healthcare-v1.netlify.app/
- The six LinkedIn posts are not coding projects. Two became community work, three informed the About text, and the Kumasi day trip is not used

- Tagline, bio, project summaries and services: approved. Edit them any time with the pencil (see README)
- Editing: pencil on the page, GitHub login behind a double click on "Judith", Publish saves to GitHub, Vercel rebuilds
- Repository: public, `Juditho19/portfolio`. Hosting: Vercel

**Still needed from Judith**
- [ ] More coding projects: title, what it does, her role, tools, links, screenshot
- [ ] Her role and the tools used on Optimal Healthcare
- [ ] Skills and tools she wants listed
- [ ] Real testimonials, whenever available
- [ ] The GitHub OAuth App for the pencil (steps in README)
