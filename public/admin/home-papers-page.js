// "Home page papers": a custom /admin page listing every publication with a
// star to click. A click flips `selected` in the paper's YAML file and
// commits it to the repository straight away, with the token the CMS signed
// in with. Sveltia has no API to change an entry from its own list, hence
// this page, which talks to GitHub itself.
(() => {
  const { React } = window.CMS;
  const { createElement: h, useEffect, useState } = React;

  // Same values as `backend` in config.yml.
  const REPO = 'elias-ramzi/elias-ramzi.github.io';
  const BRANCH = 'main';
  const DIR = 'src/content/publications';
  const API = 'https://api.github.com';

  // Sveltia 5.x keeps the signed-in account, with its token, in localStorage.
  const token = () => {
    try {
      return JSON.parse(localStorage.getItem('sveltia-cms.user') ?? 'null')?.token;
    } catch {
      return undefined;
    }
  };

  const github = async (path, { method = 'GET', body } = {}) => {
    const res = await fetch(API + path, {
      method,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token()}`,
        Accept: 'application/vnd.github+json',
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `GitHub answered ${res.status}`);
    return data;
  };

  // Top-level `key: value` of a simple YAML file (quotes removed).
  const field = (text, key) => {
    const m = text.match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'));
    if (!m) return '';
    const v = m[1].trim();
    if (/^[>|]/.test(v)) {
      // Folded or literal block: the indented lines that follow.
      const rest = text.slice(m.index + m[0].length + 1).split('\n');
      const lines = [];
      for (const line of rest) {
        if (line && !/^\s/.test(line)) break;
        lines.push(line.trim());
      }
      return lines.join(' ').trim();
    }
    const q = v[0];
    if (q !== '"' && q !== "'") return v;
    // Quoted value, possibly continued on the following indented lines.
    let out = v.slice(1);
    const rest = text.slice(m.index + m[0].length + 1).split('\n');
    for (let i = 0; !out.endsWith(q) && i < rest.length && /^\s/.test(rest[i]); i++) {
      out += ` ${rest[i].trim()}`;
    }
    return out.endsWith(q) ? out.slice(0, -1) : out;
  };

  const parse = (file) => ({
    ...file,
    title: field(file.text, 'title') || file.name,
    venue: field(file.text, 'venue'),
    date: field(file.text, 'date'),
    selected: field(file.text, 'selected') === 'true',
  });

  const withSelected = (text, on) =>
    /^selected:.*$/m.test(text)
      ? text.replace(/^selected:.*$/m, `selected: ${on}`)
      : /^date:.*$/m.test(text)
        ? text.replace(/^date:.*$/m, (line) => `${line}\nselected: ${on}`)
        : `${text.replace(/\n?$/, '\n')}selected: ${on}\n`;

  const base64 = (text) => {
    let bin = '';
    for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
    return btoa(bin);
  };

  const loadPapers = async () => {
    const query = `query($owner: String!, $name: String!, $expr: String!) {
      repository(owner: $owner, name: $name) { object(expression: $expr) {
        ... on Tree { entries { name path oid object { ... on Blob { text } } } }
      } } }`;
    const [owner, name] = REPO.split('/');
    const { data, errors } = await github('/graphql', {
      method: 'POST',
      body: { query, variables: { owner, name, expr: `${BRANCH}:${DIR}` } },
    });
    if (errors?.length) throw new Error(errors[0].message);
    return (data.repository.object?.entries ?? [])
      .filter((e) => e.name.endsWith('.yaml') && e.object?.text != null)
      .map((e) => parse({ name: e.name.replace(/\.yaml$/, ''), path: e.path, sha: e.oid, text: e.object.text }))
      .sort((a, b) => b.date.localeCompare(a.date));
  };

  const s = {
    page: { padding: '24px 32px', maxWidth: '760px' },
    intro: { margin: '0 0 20px', opacity: 0.8, lineHeight: 1.5 },
    list: { listStyle: 'none', margin: 0, padding: 0 },
    row: { borderBottom: '1px solid color-mix(in srgb, currentColor 15%, transparent)' },
    button: {
      display: 'flex', alignItems: 'center', gap: '14px', width: '100%',
      padding: '10px 8px', border: 'none', background: 'transparent',
      color: 'inherit', font: 'inherit', textAlign: 'start', cursor: 'pointer',
    },
    venue: { display: 'block', fontSize: '0.85em', opacity: 0.7 },
    note: { margin: '16px 0', padding: '10px 14px', borderRadius: '6px',
      background: 'color-mix(in srgb, currentColor 8%, transparent)' },
    error: { color: '#e5484d' },
  };

  const STAR =
    'M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z';
  const star = (on) =>
    h('svg', { viewBox: '0 0 24 24', width: 26, height: 26, 'aria-hidden': true,
      style: { flex: 'none', color: on ? '#e3a008' : 'currentColor' } },
      h('path', { d: STAR, fill: on ? 'currentColor' : 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinejoin: 'round' }));

  function HomePapersPage() {
    const [papers, setPapers] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(null);
    const [changed, setChanged] = useState(false);

    useEffect(() => {
      if (!token()) {
        setError('Sign in to the CMS first.');
        return;
      }
      loadPapers().then(setPapers, (e) => setError(`Could not load the papers: ${e.message}`));
    }, []);

    const toggle = async (paper) => {
      const on = !paper.selected;
      const text = withSelected(paper.text, on);
      setBusy(paper.path);
      setError('');
      try {
        const res = await github(`/repos/${REPO}/contents/${paper.path}`, {
          method: 'PUT',
          body: {
            message: `Admin: ${on ? 'select' : 'unselect'} publication “${paper.name}”`,
            content: base64(text),
            sha: paper.sha,
            branch: BRANCH,
          },
        });
        setPapers((list) => list.map((p) =>
          p.path === paper.path ? { ...p, text, sha: res.content.sha, selected: on } : p));
        setChanged(true);
      } catch (e) {
        setError(`Could not save “${paper.title}”: ${e.message}. Reload the page and try again.`);
      } finally {
        setBusy(null);
      }
    };

    const count = papers?.filter((p) => p.selected).length ?? 0;
    return h('div', { style: s.page },
      h('p', { style: s.intro },
        'Click a star to show a paper on the home page (filled star) or not (empty star). ',
        'Each click is saved at once as a commit on main; the site updates about a minute later.'),
      changed && h('p', { style: s.note, role: 'status' },
        'Saved. Reload /admin before editing these papers in the editor, so it sees the new versions. ',
        h('button', { type: 'button', onClick: () => location.reload() }, 'Reload now')),
      error && h('p', { style: s.error, role: 'alert' }, error),
      !papers && !error && h('p', null, 'Loading…'),
      papers && h('p', null, `${count} of ${papers.length} on the home page.`),
      papers && h('ul', { style: s.list },
        papers.map((p) => h('li', { key: p.path, style: s.row },
          h('button', {
            type: 'button',
            style: { ...s.button, opacity: busy === p.path ? 0.5 : 1 },
            'aria-pressed': p.selected,
            disabled: busy !== null,
            onClick: () => toggle(p),
          },
          star(p.selected),
          h('span', null, p.title, h('span', { style: s.venue }, p.venue || p.date.slice(0, 4))),
          )))));
  }

  window.CMS.registerCustomPage({
    id: 'home-papers',
    label: 'Home page papers',
    icon: 'star',
    component: HomePapersPage,
  });
})();
