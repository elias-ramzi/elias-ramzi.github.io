import type { ImageMetadata } from 'astro';
import { getCollection, getEntry } from 'astro:content';
import { z } from 'astro/zod';
import { marked } from 'marked';
import { parse } from 'yaml';

/* ── Data ──────────────────────────────────────────────────────────────── */

export async function getProfile() {
  const entry = await getEntry('profile', 'profile');
  if (!entry) throw new Error('src/content/profile.yaml is missing');
  return entry.data;
}

export async function getNews() {
  return (await getCollection('news')).sort((a, b) => a.id.localeCompare(b.id)).map((e) => e.data);
}

const newsFile = import.meta.glob<string>('../content/news.yaml', { query: '?raw', import: 'default', eager: true });

/** Number of news items on the home page (`shown` in news.yaml, default 5). */
export function getNewsShown(): number {
  const raw = Object.values(newsFile)[0] ?? '';
  const result = z.coerce.number().int().min(0).safeParse(parse(raw)?.shown ?? 5);
  if (!result.success) console.warn('⚠ src/content/news.yaml: "shown" must be a whole number; using 5');
  return result.success ? result.data : 5;
}

export type Publication = Awaited<ReturnType<typeof getPublications>>[number];

/** Newest first. */
export async function getPublications() {
  const entries = await getCollection('publications');
  return entries
    .map((e) => ({ id: e.id, ...e.data }))
    .sort((a, b) => b.date.getTime() - a.date.getTime() || a.title.localeCompare(b.title));
}

/* ── Images ────────────────────────────────────────────────────────────── */

const images = import.meta.glob<ImageMetadata>(
  ['../content/images/*.{avif,webp,png,jpg,jpeg,gif}', '../content/publications/images/*.{avif,webp,png,jpg,jpeg,gif}'],
  { import: 'default', eager: true },
);

/**
 * Finds an image from the value of an image field. Only the file name
 * matters, so "images/x.png", "./images/x.png" and "/src/.../x.png" (any
 * form the CMS may write) all work. Unknown files are reported, not fatal.
 */
export function findImage(value: string, folder: 'images' | 'publications/images'): ImageMetadata | undefined {
  if (!value) return undefined;
  const name = value.split('/').pop();
  const found = images[`../content/${folder}/${name}`];
  if (!found) console.warn(`⚠ image not found: src/content/${folder}/${name}`);
  return found;
}

/* ── Text ──────────────────────────────────────────────────────────────── */

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Markdown (paragraphs, links, emphasis) to HTML. The text is the site owner's own. */
export const markdown = (text: string) => marked.parse(text, { async: false });
export const markdownInline = (text: string) => marked.parseInline(text, { async: false });

/** Plain text, e.g. for meta descriptions. */
export const plain = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Author list as HTML, with the site owner's name emphasised and each `*` (equal contribution) as a superscript. */
export function authorsHtml(authors: string, owner: string) {
  return escape(authors)
    .replaceAll(escape(owner), `<strong>${escape(owner)}</strong>`)
    .replaceAll('*', '<sup>*</sup>');
}

/** Whether a paper marks authors with `*` for equal contribution (the lists showing it then explain the mark). */
export const hasEqualContribution = (pub: { authors: string }) => pub.authors.includes('*');

/* ── Dates ─────────────────────────────────────────────────────────────── */

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const monthYear = (d: Date) =>
  d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
