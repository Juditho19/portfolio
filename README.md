# Judith Onyejekwe Ifeoma: portfolio

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev        # open http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run check` | Type-check, lint and unit tests |
| `npm run build` | Build the live version |
| `npm run test:e2e` | Browser tests (run `npx playwright install chromium` once first) |

Project rules are in `CLAUDE.md`, the plan in `docs/PLAN.md` and reusable prompts in `prompt.md`.

## Edit the site from the page

1. Double-click **Judith** at the top (double-tap on a phone) and sign in with GitHub. Only the account `Juditho19` is let in.
2. Press the pencil, bottom right.
3. Click anything on the page, or use the panel: **Text** for words, links, projects and services; **Pictures** for every picture, the hero portrait included; **Sections** to move, hide or restyle a section; **Design** for colors, fonts, text size and corners.
4. Press **Save**. The tools disappear and you see the finished page. Only you can see it, in this browser.
5. Press **Publish**, or **Keep editing**. Publish saves one commit to this repository, and Vercel rebuilds the site in a minute or two. The letters fill up while you wait and turn to LIVE when visitors can see the change.

Until you publish, changes are a draft in your own browser. Undo, Redo and Discard work on the draft. To go back to an older published version, revert its commit on GitHub.

Everything the pencil changes is in `src/content/site.json`, checked by `src/modules/content/schema.ts`. You can edit that file by hand too. Uploaded pictures are kept in the Vercel Blob store `portfolio-pictures`, not in this repository. Publishing never deletes an old one, so earlier versions of the site keep their pictures; clear out unused ones in Vercel under Storage. The hero portrait takes one photo, or a ZIP of numbered frames (JPG, PNG, WebP; several ZIPs at once are fine) that moves as people scroll. Frames with a removed background stand free, whole photos show as a card. Frames are stored as soon as they are uploaded, under an address nobody can guess, and shown to visitors only after you publish. Your own portrait takes the place of the moving frames in `public/frames`, which stay there: "Bring back the original" returns to them.

## Set up editing (once)

1. On GitHub: Settings, Developer settings, OAuth Apps, New OAuth App.
   - Homepage URL: `https://judith-onyejekwe.vercel.app`
   - Authorization callback URL: `https://judith-onyejekwe.vercel.app/api/editor/callback`
2. On the host, add these environment variables for Production, then redeploy:

| Name | Value |
|---|---|
| `GITHUB_CLIENT_ID` | From the OAuth App |
| `GITHUB_CLIENT_SECRET` | From the OAuth App. Never put it in a file here |

Vercel added the key of the picture store (`BLOB_READ_WRITE_TOKEN`) itself when the store was connected. Its address is in `src/modules/storage/host.ts`.

Optional: `SESSION_SECRET` (32 characters or more, to seal sessions with a key of their own), `EDITOR_GITHUB_LOGIN` (who may edit), `EDITOR_BRANCH` (default `main`), `NEXT_PUBLIC_SITE_URL` (only with your own domain).

To try the editor on your computer without GitHub, run it with `NEXT_PUBLIC_EDITOR_DEMO=1`. Publish is switched off in that mode.
