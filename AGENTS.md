# CaterPro Client

## Current repository state

- This is a Next.js App Router scaffold; most files under `src/` (routes under `src/app/**`, components, hooks, `src/lib/*`, `src/types/index.ts`) are **0-byte placeholders**. They exist to define the intended structure and do not yet compile/export anything.
- Root `tailwind.config.ts`, `components.json`, `.env.example`, and `.env.local` are also empty placeholders. `.env*` is gitignored.

## Commands

- Dev server: `npm run dev` (http://localhost:3000)
- Lint: `npm run lint` (ESLint 10 flat config, `eslint-config-next`)
- Production build: `npm run build`, then `npm start`
- Typecheck: `npx next typegen && npx tsc --noEmit`. Plain `npx tsc --noEmit` fails on generated globals such as `LayoutProps` until Next has generated route types under `.next/types`.
- There is no test runner or test script configured.

## Toolchain and structure

- Next.js `16.5.3`, React `19.3.1`, TypeScript strict mode, path alias `@/*` → `src/*`.
- `next.config.ts` enables `cacheComponents`, `partialPrefetching`, `reactCompiler`, and `experimental.agentFeedback`. Do not remove these flags casually; `cacheComponents` in particular restricts how dynamic data and Suspense are used.
- Styling is Tailwind CSS v4 through the `@tailwindcss/turbopack` loader rule in `next.config.ts`; `src/app/globals.css` uses `@import "tailwindcss"`. There is no active JS Tailwind config.
- Intended layout: public pages (`/`, `/about`, `/contact`, `/packages`, `/login`, `/register`, `/payment/*`), role dashboards under `src/app/dashboard/{admin,manager,customer}`, auth catch-all API route at `src/app/api/auth/[...all]/route.ts`, and domain components under `src/components/{home,layout,packages,dashboard,shared,ai}`. Put new code in these established locations rather than inventing parallel structures.

## Next.js 16 source of truth

- Installed Next.js differs from older App Router conventions; consult `node_modules/next/dist/docs/` before writing routing, config, or data-fetching code.
- Keep the auto-managed `nextjs-agent-*` blocks below intact and commit this `AGENTS.md` with related changes, as required by the installed Next.js CLI.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
