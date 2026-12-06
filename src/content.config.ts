/**
 * Content collections. Everything here is edited from /admin (Sveltia CMS,
 * configured in public/admin/config.yml) or by hand.
 *
 *   src/content/profile.yaml              name, bio, links, photo, CV
 *   src/content/news.yaml                 news items, newest first
 *   src/content/publications/<id>.yaml    one file per paper; <id> is the
 *                                         anchor on /publications/#<id>
 *
 * Image fields hold a file name in src/content/images/ (profile) or
 * src/content/publications/images/ (paper figures); see src/lib/content.ts.
 */
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';

/** Optional text: also accepts an empty field or null as left by the CMS. */
const text = z
  .string()
  .nullish()
  .transform((v) => v?.trim() ?? '');

/** Optional link: empty, or an absolute http(s) URL or a site path. */
const link = text.refine((v) => v === '' || /^(https?:\/\/|\/)/.test(v), {
  message: 'must start with https:// or /',
});

const publications = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/publications' }),
  schema: z.object({
    title: z.string().trim().min(1),
    authors: z.string().trim().min(1),
    venue: text,
    date: z.coerce.date(),
    selected: z.boolean().nullish().transform((v) => v ?? false),
    paper: link,
    code: link,
    project: link,
    image: text,
    image_alt: text,
    abstract: text,
  }),
});

const news = defineCollection({
  loader: file('src/content/news.yaml', {
    parser: (raw) => {
      const items = (parse(raw)?.items ?? []) as Array<Record<string, unknown>>;
      // Entries need an id: their position, so the order of the file is kept.
      return items.map((item, i) => ({ ...item, id: String(i).padStart(3, '0') }));
    },
  }),
  schema: z.object({
    date: z.coerce.date().nullish(),
    text: z.string().trim().min(1),
  }),
});

const profile = defineCollection({
  loader: file('src/content/profile.yaml', {
    parser: (raw) => [{ ...parse(raw), id: 'profile' }],
  }),
  schema: z.object({
    name: z.string().trim().min(1),
    role: z.string().trim().min(1),
    /** Home page title; the role when empty. */
    headline: text,
    affiliation: text,
    affiliation_url: link,
    location: text,
    description: z.string().trim().min(1),
    photo: text,
    photo_alt: text,
    bio: z.string().trim().min(1),
    email: text,
    links: z
      .array(z.object({ label: z.string().trim().min(1), url: link }))
      .nullish()
      .transform((l) => (l ?? []).filter((x) => x.url)),
    cv: link,
    thesis: link,
  }),
});

export const collections = { publications, news, profile };
