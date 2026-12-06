# elias-ramzi.github.io

Personal website of Elias Ramzi: <https://elias-ramzi.github.io>.

A static site built with [Astro](https://astro.build) and published on GitHub
Pages by GitHub Actions. Content is plain YAML in `src/content/`, editable from
the browser at [`/admin`](https://elias-ramzi.github.io/admin/).

## Commands

Node.js 22.23 or later.

| Command | Effect |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local preview with live reload at <http://localhost:4321> |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm run check` | Check types and content |
| `npm run cv` | Compile the CV PDF (needs TeX Live with moderncv) |

## Content

```
src/content/
├── profile.yaml            name, role, bio, links, photo, CV and thesis
├── news.yaml               news items, newest first
├── images/                 profile photo
└── publications/
    ├── <id>.yaml           one file per paper (anchor /publications/#<id>)
    └── images/             paper figures
cv/resume_elias_ramzi.tex   CV source (LaTeX), compiled to public/files/pdf/
public/files/pdf/           PhD thesis (the CV PDF is built, not committed)
```

Text fields (bio, news, abstracts) accept Markdown: `**bold**`, `_italic_`,
`[link](https://…)`. A paper with `selected: true` (a filled star in
`/admin`; the **Home page papers** page, the star in the top bar, toggles them
with one click each) also appears on the home page. `shown` in `news.yaml` sets how many
news items the home page lists; the rest are under “Older news”.

## Admin

<https://elias-ramzi.github.io/admin/> runs [Sveltia CMS](https://sveltiacms.app).
Every **Save** is a commit on `main`, and the site is republished about a
minute later. Pull before working locally.

**CV** opens the LaTeX source of the CV in a code editor. Saving it recompiles
the PDF (2–3 minutes). If LaTeX fails or the CV runs past two pages, the
deploy stops and the site keeps the previous version: the error is in the
failed run under the repository's **Actions** tab.

Sign-in uses a GitHub **fine-grained personal access token**:

1. GitHub › Settings › Developer settings › Personal access tokens ›
   Fine-grained tokens › **Generate new token**.
2. Repository access: **Only select repositories** › `elias-ramzi.github.io`.
3. Permissions › Repository permissions › **Contents: Read and write**.
4. On `/admin`, **Sign In Using Access Token** and paste it. The browser keeps
   it; sign out from the account menu to remove it.

("Sign in with GitHub" would need an OAuth relay such as
[sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth), which GitHub
Pages cannot host, so it is disabled in `public/admin/config.yml`.)

The CMS version is pinned in `public/admin/index.html`, with its
Subresource Integrity hash. To upgrade, change the version there and in the
first line of `public/admin/config.yml`, then recompute the hash:

```bash
curl -sL https://unpkg.com/@sveltia/cms@<version>/dist/sveltia-cms.js | openssl dgst -sha384 -binary | openssl base64 -A
```

## Deployment

`.github/workflows/deploy.yml` builds and deploys on every push to `main`. In
the repository settings, **Pages › Build and deployment › Source** must be
**GitHub Actions**.
