# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal academic website for Elias Ramzi (AI Research Scientist), served at https://elias-ramzi.github.io. A static [Astro](https://astro.build) site, built and published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main` (the repo's Pages source must be "GitHub Actions"). Content is YAML, edited by hand or from `/admin` ([Sveltia CMS](https://sveltiacms.app)), whose saves are commits on `main`: **`git pull` before working locally**.

## Commands

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # -> dist/
npm run preview   # serve dist/; the only way to see the CSP in action
npm run check     # astro check: types + content schemas (CI runs it too)
npm run cv        # compile the CV PDF (needs TeX Live; CI runs it too)
npm run icons     # favicon.ico + apple-touch-icon.png from public/favicon.svg
```

There is no test suite. Verification = `check` and `build` pass, and the pages render correctly (`preview` for anything touching scripts or the CSP).

## Content model

All content is in `src/content/`, validated by the schemas in `src/content.config.ts`:

- `profile.yaml` — name, role, home-page `headline`, bio (Markdown), sidebar links (icon picked from the URL's host), photo, CV/thesis PDF paths.
- `news.yaml` — `shown:` (how many items the home page shows, default 5; the rest fold under "Older news") and an `items:` list, newest first; optional `date`, Markdown `text`. `shown` is read by `getNewsShown()` in `src/lib/content.ts`, not by the collection schema.
- `publications/<id>.yaml` — one paper per file. `<id>` is the anchor `/publications/#<id>`; don't rename existing ones (old URLs redirect to them, see `redirects` in `astro.config.mjs`). `selected: true` puts a paper on the home page (a star to click in /admin: the custom `star` field type in `public/admin/star-field.js`). Authors are a plain comma-separated string; the owner's name is bolded automatically, and a `*` after a name (equal contribution) becomes a superscript, with an "* Equal contribution." note on the lists that show one.
- Images: `src/content/images/` (profile) and `src/content/publications/images/` (figures). Image fields store a path, but only the file name is used (`findImage` in `src/lib/content.ts`), so any form the CMS writes works. Astro optimizes them at build.
- PDFs: `public/files/pdf/` (served at `/files/pdf/…`).

`public/admin/config.yml` mirrors these schemas for the CMS: **when adding or renaming a field, change both files.** Validate the CMS config against `https://unpkg.com/@sveltia/cms@<version>/schema/sveltia-cms.json`.

## Code layout

- `src/layouts/Base.astro` — `<head>` (meta, Open Graph, font preload), header bar, the two-column page (sidebar + main), footer, speculation rules.
- `src/components/` — `Header` (logo + nav), `Logo` (the site's mark, inline SVG in `currentColor`; `public/favicon.svg` is the same drawing with fixed colours, keep them in sync; after changing it, `npm run icons` regenerates `public/favicon.ico` and `public/apple-touch-icon.png`, the bitmap icons Safari and home screens use), `Sidebar` (photo, name, email, location and profile links, on every page), `Icon` (inline SVG icons: Simple Icons brands, Lucide glyphs, a hand-drawn LinkedIn), `Footer`, `PublicationItem`.
- `src/pages/` — `index` (headline, About me, news, selected papers), `publications` (by year), `cv`, `404`.
- `src/styles/global.css` — the only stylesheet: cascade layers, design tokens with `light-dark()` (and a `prefers-color-scheme` fallback), container queries, cross-document view transitions. The sidebar sits beside the content from 60rem and switches to a compact layout through a container query when it spans the page.
- `public/admin/` — Sveltia CMS, pinned version + SRI hash in `index.html`, its own CSP there; `star-field.js` registers the `star` field type and `home-papers-page.js` the "Home page papers" page (stars to click, each click committed through the GitHub API with the token Sveltia keeps in `localStorage['sveltia-cms.user']`; check that key when upgrading Sveltia). Both load after the CMS script, before it starts.

## Web platform conventions

The site follows [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (Chrome/Edge/Firefox/MDN). Before writing or changing HTML, CSS or client-side JS, search and retrieve the relevant guide (`npx -y modern-web-guidance@latest search "<query>"`, then `retrieve "<id>"`). In particular:

- **Browser support:** Baseline Widely available features freely; newer ones only as progressive enhancement or with the fallback the guide gives (e.g. `light-dark()` has a media-query fallback; view transitions and speculation rules simply do nothing where unsupported).
- No JavaScript is shipped to visitors; keep it that way unless a feature truly needs it. Native `<details>` for disclosures.
- **CSP:** Astro writes a `<meta>` Content Security Policy with the hash of each inline script/style (`security.csp` in `astro.config.mjs`). GitHub Pages can't send headers, so `frame-ancestors` and other header-only protections are unavailable. Register the hash of any new inline script (`Astro.csp.insertScriptHash`).
- Accessibility: one `<h1>` per page, sequential headings, landmarks, visible `:focus-visible` outlines, `alt` on every image, text contrast ≥ 4.5:1 in both color schemes.

## Local development

`.claude/docs/local-dev.md` — serving the site, testing `/admin` locally, and compiling the CV through the web-latex-mcp server. Read it before compiling the CV.

## Context files

- `cv/resume_elias_ramzi.tex` — LaTeX source of the CV (moderncv), also editable as raw text from /admin ("CV"). The PDF, `public/files/pdf/resume_elias_ramzi.pdf`, is gitignored: `npm run cv` (`scripts/build-cv.mjs`) compiles it, and the deploy workflow runs that before the Astro build, failing if LaTeX fails or the CV exceeds two pages. For editing with previews, the web-latex-mcp MCP server (project id `resume`) compiles it in place on 0.5.0+. It compiles against moderncv 2.3.1, vendored in `cv/moderncv/` (see `cv/latexmkrc`). See `local-dev.md`.
