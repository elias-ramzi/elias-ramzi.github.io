// Compiles the CV (cv/resume_elias_ramzi.tex) into the PDF the site serves,
// public/files/pdf/resume_elias_ramzi.pdf, and fails if it is longer than
// MAX_PAGES. Needs latexmk and a TeX distribution with moderncv and
// fontawesome5. Run by `npm run cv`, and by the deploy workflow before the
// Astro build.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

const SOURCE = 'cv/resume_elias_ramzi.tex';
const OUT_DIR = 'cv/build';
const NAME = 'resume_elias_ramzi';
const TARGET = `public/files/pdf/${NAME}.pdf`;
const MAX_PAGES = 2;
// Files the CV must load. moderncv's banking style uses TeX Gyre Pagella only
// if tgpagella.sty is installed and silently falls back to Computer Modern
// otherwise, which changes the line breaks.
const REQUIRED = ['tgpagella.sty'];

mkdirSync(OUT_DIR, { recursive: true });
const run = spawnSync(
  'latexmk',
  // cv/latexmkrc puts the vendored moderncv 2.3.1 (cv/moderncv/) first in TEXINPUTS.
  ['-r', 'cv/latexmkrc', '-pdf', '-interaction=nonstopmode', '-halt-on-error', '-file-line-error', `-outdir=${OUT_DIR}`, SOURCE],
  { encoding: 'utf8' },
);

const logPath = `${OUT_DIR}/${NAME}.log`;
const log = existsSync(logPath) ? readFileSync(logPath, 'latin1') : '';

if (run.error || run.status !== 0) {
  console.error(run.error ? `Could not run latexmk: ${run.error.message}` : `LaTeX failed on ${SOURCE}:`);
  // The error lines (file:line: message, or "! message") and what follows.
  const lines = log.split('\n');
  const at = lines.findIndex((l) => /^(\S+:\d+: |! )/.test(l));
  if (at >= 0) {
    const end = lines.findIndex((l, i) => i > at && /^Here is how much/.test(l));
    console.error(lines.slice(at, Math.min(at + 10, end > 0 ? end : Infinity)).join('\n').trim());
  } else {
    console.error((run.stdout + run.stderr).slice(-3000));
  }
  process.exit(1);
}

const fls = existsSync(`${OUT_DIR}/${NAME}.fls`) ? readFileSync(`${OUT_DIR}/${NAME}.fls`, 'utf8') : '';
const missing = REQUIRED.filter((f) => !fls.includes(`/${f}`));
if (missing.length) {
  console.error(`The CV did not load ${missing.join(', ')}: install it (TeX Gyre fonts), or the layout changes.`);
  process.exit(1);
}
if (!/^INPUT .*\/cv\/moderncv\/moderncv\.cls$/m.test(fls)) {
  console.error('The CV did not load the vendored cv/moderncv/moderncv.cls (2.3.1); check cv/latexmkrc.');
  process.exit(1);
}

const pages = Number(log.match(/Output written on .*?\((\d+) pages?/s)?.[1]);
if (!pages) {
  console.error(`Could not read the page count from ${logPath}.`);
  process.exit(1);
}
if (pages > MAX_PAGES) {
  console.error(`The CV is ${pages} pages long; it must fit on ${MAX_PAGES}. Nothing was published.`);
  process.exit(1);
}

copyFileSync(`${OUT_DIR}/${NAME}.pdf`, TARGET);
console.log(`CV compiled: ${pages} pages -> ${TARGET}`);
