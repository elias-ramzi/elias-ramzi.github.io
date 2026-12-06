// Generates the bitmap icons from public/favicon.svg, for browsers that don't
// use SVG icons (Safari shows a letter instead) and for home-screen icons:
//   public/favicon.ico            16, 32 and 48 px
//   public/apple-touch-icon.png   180 px
// The logo is drawn in the accent blue on a light rounded square, so it reads
// on light and dark tab bars alike. Run after changing the logo:
//   npm run icons
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const BLUE = '#1b589e'; // --accent-light
const PAPER = '#fbf9f5'; // --paper-light

const svg = readFileSync('public/favicon.svg', 'utf8');
const drawing = svg
  .replace(/^[\s\S]*?<\/style>/, '') // drop the <svg> tag, comment and colour styles
  .replace(/<\/svg>\s*$/, '')
  .replaceAll('currentColor', BLUE);

/** The logo on a paper square: `inset` of padding, `radius` corners (viewBox units). */
const tile = ({ inset, radius }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${PAPER}"/>
  <g transform="translate(${inset} ${inset}) scale(${(64 - 2 * inset) / 64})">${drawing}</g>
</svg>`;

const png = (source, size) => sharp(Buffer.from(source), { density: 72 * (size / 64) * 4 }).resize(size, size).png().toBuffer();

// Small sizes: little padding, so the drawing stays as large as possible.
const small = tile({ inset: 2, radius: 12 });
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(small, size)));

// An ICO file holding PNG images: 6-byte header, 16-byte entry per image, data.
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(images.length, 4);
let offset = 6 + 16 * images.length;
const entries = images.map((data, i) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(sizes[i] % 256, 0);
  entry.writeUInt8(sizes[i] % 256, 1);
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(data.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += data.length;
  return entry;
});
writeFileSync('public/favicon.ico', Buffer.concat([header, ...entries, ...images]));

// Home-screen icon: iOS rounds the corners itself and fills transparency with
// black, so a full square with more breathing room.
writeFileSync('public/apple-touch-icon.png', await png(tile({ inset: 7, radius: 0 }), 180));

console.log('Wrote public/favicon.ico (16, 32, 48 px) and public/apple-touch-icon.png (180 px)');
