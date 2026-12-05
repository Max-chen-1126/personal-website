// Public-repo rules: nothing private or copyrighted gets committed.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoFiles, report, root } from '../helpers.mjs';

const files = repoFiles();
const TEXT = /\.(astro|ts|mjs|js|json|jsonc|ya?ml|md|mdx|css|txt|html)$|^public\/_headers$/;
const PUBLIC_EMAIL = 'hi@weilingchen.fyi';

test('no secrets or env files', () => {
  const bad = files.filter((f) => /(^|\/)\.env(\.|$)|\.dev\.vars$|\.(pem|key|p12)$/.test(f) && !f.endsWith('.env.example'));
  report(bad, 'remove the file from git; secrets never belong in this public repo.');
});

test(`the only email address on the site is ${PUBLIC_EMAIL}`, () => {
  const bad = [];
  for (const f of files.filter((f) => TEXT.test(f) && f !== 'package-lock.json' && !f.startsWith('tests/'))) {
    readFileSync(join(root, f), 'utf8').split('\n').forEach((line, i) => {
      for (const [email] of line.matchAll(/[\w.%+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi)) {
        if (email !== PUBLIC_EMAIL && !/@(example\.(com|org)|users\.noreply\.github\.com|anthropic\.com)$/i.test(email))
          bad.push(`${f}:${i + 1}: ${email}`);
      }
    });
  }
  report(bad, `use ${PUBLIC_EMAIL} (Cloudflare Email Routing forwards it); never commit a personal address.`);
});

/** True if a JPEG/PNG carries an EXIF GPS IFD (tag 0x8825 in IFD0). */
function hasGps(buf) {
  let tiff = -1;
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i < buf.length - 10; ) {
      if (buf[i] !== 0xff) break;
      const len = buf.readUInt16BE(i + 2);
      if (buf[i + 1] === 0xe1 && buf.toString('latin1', i + 4, i + 10) === 'Exif\0\0') { tiff = i + 10; break; }
      i += 2 + len;
    }
  } else if (buf.toString('latin1', 1, 4) === 'PNG') {
    const at = buf.indexOf('eXIf', 8, 'latin1');
    if (at > 0) tiff = at + 4;
  }
  if (tiff < 0) return false;
  const le = buf.toString('latin1', tiff, tiff + 2) === 'II';
  const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
  const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
  const ifd = tiff + u32(tiff + 4);
  for (let n = 0, count = u16(ifd); n < count; n++) if (u16(ifd + 2 + n * 12) === 0x8825) return true;
  return false;
}

test('images carry no GPS location', () => {
  const bad = files.filter((f) => /\.(jpe?g|png)$/i.test(f) && hasGps(readFileSync(join(root, f))));
  report(bad, 'strip EXIF before committing, e.g. `exiftool -gps:all= <file>` or re-export without location.');
});

test('public/ holds only site-wide assets', () => {
  const allowed = new Set(['public/_headers', 'public/favicon.svg', 'public/og.png', 'public/robots.txt']);
  const bad = files.filter((f) => f.startsWith('public/') && !allowed.has(f));
  report(bad, 'put note images next to the note (`<NN>-<slug>/index.mdx` + image) so Astro optimises them; extend the allowlist here only for new site-wide assets.');
});
