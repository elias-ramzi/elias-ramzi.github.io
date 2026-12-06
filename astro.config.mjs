// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://elias-ramzi.github.io',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/publication/') })],

  // Old Jekyll URLs keep working: each becomes a small page that redirects.
  redirects: {
    '/about': '/',
    '/resume': '/cv/',
    '/phd': '/files/pdf/manuscrit_these_elias_ramzi_final.pdf',
    '/publication/2021-12-07-roadmap': '/publications/#roadmap',
    '/publication/2022-10-24-happier': '/publications/#happier',
    '/publication/2023-07-23-heat': '/publications/#heat',
    '/publication/2024-01-01-suprank': '/publications/#suprank',
    '/publication/2024-07-03-item-improving-training-and-evaluation-of-message-passing': '/publications/#item',
    '/publication/2024-10-01-gallop': '/publications/#gallop',
    '/publication/2025-02-21-vavam': '/publications/#vavam',
    '/publication/2025-04-24-llmwrapper': '/publications/#llmwrapper',
    '/publication/2025-07-18-franca-nested-matryoshka-clustering-for-scalable-visual-representation': '/publications/#franca',
    '/publication/2026-02-28-driv-ex-counterfactual-explanations-for-driving-llms': '/publications/#driv-ex',
    '/publication/2026-06-05-test-time-trajectory-optimization-for-autonomous-driving': '/publications/#toad',
    '/publication/2026-07-30-pictura': '/publications/#pictura',
    '/publication/2026-08-28-vatix': '/publications/#vatix',
  },

  // Content Security Policy. GitHub Pages cannot send HTTP headers, so Astro
  // writes it as a <meta> tag on every page, with the hash of each inline
  // script and style it emits; anything else is blocked. /admin has its own
  // policy (public/admin/index.html).
  security: {
    csp: {
      algorithm: 'SHA-384',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },

  // Fonts are always served as files: Vite would otherwise inline small ones
  // as data: URLs inside the CSS.
  vite: {
    build: {
      assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    },
  },

  devToolbar: { enabled: false },
});
