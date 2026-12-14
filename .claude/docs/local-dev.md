# Local development

Notes for future coding agents (and humans) working in this repo. Two
workflows: serving the Astro site, and compiling the CV. The repo is used on
two machines whose toolchains differ, so each section says which one it is
about:

|  | macOS (`/Users/elias/...`) | Linux (`/home/eramzi/...`) |
| --- | --- | --- |
| Node | 26 (CI uses 24, from `.nvmrc`) | 24 in `~/.local/node-24/bin` (`/opt/node` is 22.23.2, too old for Astro) |
| TeX | TeX Live 2023, moderncv 2.3.1 | TeX Live 2026 in `~/texlive/2026` (moderncv 2.6.1) |
| web-latex-mcp | 0.7.1, `resume` is a local project | 0.4.0 when last noted |

## 1. Serving the website locally

Astro 7 needs Node >= 22.23. Then:

```bash
npm install
npm run dev       # http://localhost:4321, reloads on save
npm run build     # dist/, what GitHub Pages serves
npm run preview   # serves dist/ (use it to check the CSP: dev mode skips it)
npm run check     # type and content-schema check, also run in CI
```

**In a git worktree under `.claude/worktrees/`** (Claude Code sessions), `check`
and `build` fail with *Tsconfig not found astro/tsconfigs/strict*: the main
checkout's `tsconfig.json`, a parent directory without `node_modules`, gets
resolved too. Build from a copy outside the repo tree instead (or install
`node_modules` in the main checkout).

`.claude/launch.json` has both servers (`site` = dev on 4321, `site-built` =
preview on 4322) for the desktop app's browser pane.

The Content Security Policy is only written into the built pages: check CSP
issues with `build` + `preview`, never with `dev`. A new inline `<script>` must
have its hash registered (`Astro.csp.insertScriptHash`, see
`src/layouts/Base.astro`) or the browser blocks it.

### Testing /admin locally

With `npm run dev`, open <http://localhost:4321/admin/index.html> in Chrome or
Edge, choose "Work with Local Repository" and pick the repo folder. Edits go
straight to the working tree, no commit. The browser pane of the desktop app
cannot do this (no File System Access API there).

## 2. Compiling the CV with web-latex-mcp

The CV source is `cv/resume_elias_ramzi.tex`. It is also editable from /admin
(the "CV" entry), so `git pull` before touching it. The PDF,
`public/files/pdf/resume_elias_ramzi.pdf` (served at
`/files/pdf/resume_elias_ramzi.pdf`, linked from `/cv/` through the `cv` field
of `src/content/profile.yaml`), is **not committed**: the deploy workflow
compiles it on every push to main with `npm run cv` (`scripts/build-cv.mjs`:
latexmk, then a check that it is at most two pages, then a copy to
`public/files/pdf/`). Run `npm run cv` locally for the same PDF; on macOS it
takes ~4 s. CI uses Ubuntu 24.04's TeX Live 2023, like the Mac.

**Check the server version first — the workflow differs.** `server_info()`
reports it, and `list_projects()` shows whether `resume` is registered and how.

### 0.5.0 and later (macOS): a local project

Registered once, persisted in `.web_latex_mcp/registry.json`:

```text
register_project(project="resume", path="<repo>/cv/resume_elias_ramzi.tex")
```

Nothing is cloned: `read_file`, `edit_file`, `compile` act on the real
working-tree file. The loop is edit → `compile(project="resume")` → check
with `render_pages` → commit the `.tex` with plain `git` (CI compiles and
publishes the PDF; `npm run cv` refreshes the local copy).

- Every git tool (`status`, `diff`, `commit`, `push`, `discard`,
  `project_sync`, `reset_to_remote`, `read_file` with a `ref`) **refuses** a
  local project by design. Use `git` in the shell.
- `compile` failures carry `missingPackages` plus an install hint.
- `doctor()` reports the whole toolchain in one call — run it before debugging
  a machine-level failure.
- `render_pages` rasterizes pages (with `clip` for a close-up) and
  `extract_text` returns the typeset text, so an agent *can* see the render —
  use them after every layout change.

### 0.4.0 (Linux, as last noted): the clone-based workflow

Registered with the repo itself as the git remote (`gitUrl=<repo>`,
`rootFile="cv/resume_elias_ramzi.tex"`), the server compiles a
**clone** in `.web_latex_mcp/resume` and only ever sees **committed** state:
edit → `git commit` → `project_sync(project="resume", mode="pull")` → compile.
Skipping the commit or the sync silently compiles the previous version. Never
use the server's `edit_file`/`write_file` there — they write to the clone.
Upgrading to 0.5.0+ and re-registering with `path` removes all of this; delete
the stale clone afterwards.

### The viewer

`viewer(project="resume", target="vscode")` returns a localhost URL for the
pdf.js viewer, which hot-reloads on each compile. The port changes when the
server restarts, so re-run it rather than reusing an old URL. Hand the URL to
the user — an agent cannot open the Simple Browser tab itself.

### Font Awesome icons

The source uses **`fontawesome5`**, loaded by moderncv 2.3's
`moderncviconsawesome.sty` — do **not** add `\usepackage{fontawesome}` (v4).
Loading both makes `fontawesome5` error out with *Incompatible version of Font
Awesome*, and v4 takes over the `\fa…` commands, so moderncv's own
`\faCircle[regular]` bullets print a literal `regular]`. Use Font Awesome 5
names: `\faEnvelope[regular]`, not v4's `\faEnvelopeO`.

### The vendored moderncv 2.3.1

The CV is laid out for moderncv **2.3.1**, which is vendored, unmodified, in
`cv/moderncv/`. `cv/latexmkrc` puts that directory first in `TEXINPUTS`.
latexmk reads it when it runs in `cv/` (web-latex-mcp), and
`scripts/build-cv.mjs` passes it with `-r`, then fails if the `.fls` shows any
other `moderncv.cls`. The installed moderncv no longer matters: 2.6.1 (TeX Live
2026, the Linux box) drops the banking style's colour and shifts the layout by
a few lines. latexmk does not rebuild when only `TEXINPUTS` changes, so after
touching `cv/latexmkrc` delete `cv/build/` (or `compile` with `clean: true`).

### Header spacing

`\vspace*{-15mm}` right after `\makecvtitle` pulls the contact row up under
the name. It is tuned for moderncv 2.3.1's banking title; the old `-23mm`
(tuned for TeX Live 2019) makes the contact row overlap the name. Re-check with
`render_pages` (clip the top quarter of page 1) after any change.

### Keeping the CV to two pages

It fits on two pages with a few spare lines (December 2026, moderncv 2.3.1). Test layout changes on a scratch copy
compiled directly with `latexmk` before touching the real file. Levers already
applied: no `\medbreak` between `\item`s, hyperlinked publication titles
instead of printed URLs, `\smallskip` between publication entries, the Sancare
and Balto internships commented out, a one-line engineering-diploma summary, the ITEM (TMLR'24) and HEAT (ICML'23)
publication entries commented out (restoring both makes 3 pages). Lever still
available: `geometry` `scale=0.84` -> `0.85` (it narrows the margins visibly).
Past that, ask the author what to cut.
