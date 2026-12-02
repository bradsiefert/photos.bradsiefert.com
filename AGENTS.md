# AGENTS.md

## Cursor Cloud specific instructions

This is a **Next.js** static photography portfolio (`photos.bradsiefert.com`). It is a
frontend-only site with no backend, database, tests, or auth. Routes live in `app/`.
Portfolio pages are People (`/`), Places, and Instant Film. Journal entries are photoset
route files under `app/journal/`.

### Services

Single service: the Next dev server.

- Dev server: `pnpm run dev` → http://localhost:3000/
- Production static build (what Netlify runs): `pnpm run build` (publishes `out/`)
- The build writes `lib/image-dimensions.ts` and the manifest icons before `next build`.
- Local `next dev` serves original image files. On Netlify, `next/image` URLs go to `/.netlify/images`.
- No lint or test scripts are defined in `package.json`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
