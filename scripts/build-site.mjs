import { buildSiteSeo } from './site-seo.mjs';
import { localizeSite } from './localize-site.mjs';
import { mkdir, rm, cp, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const url = 'https://cdn.jsdelivr.net/npm/@geekgravity/gravscope@0.2.3/dist/gravscope.modern.iife.js';
const expected = "2dc9ba74f6774c1f26d494135026a4023229b43f7d407a4d8da3d64c046df43c";
const response = await fetch(url);
if (!response.ok) throw new Error(`Published bundle download failed: ${response.status}`);
const bytes = Buffer.from(await response.arrayBuffer());
if (createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error('Published bundle checksum mismatch');
await rm('site-dist', { recursive: true, force: true });
await cp('site', 'site-dist', { recursive: true });
await cp('public/brand', 'site-dist/brand', { recursive: true });
await mkdir('site-dist/vendor', { recursive: true });
await writeFile('site-dist/vendor/gravscope.modern.iife.js', bytes);
// Content-versioned CSS prevents a cached stylesheet from hiding UI updates.
const cssHash = createHash('sha256').update(await readFile('site-dist/style.css')).digest('hex').slice(0, 12);
const html = await readFile('site-dist/index.html', 'utf8');
await writeFile('site-dist/index.html', html.replace('href="./style.css"', `href="./style.css?v=${cssHash}"`));
await localizeSite('site-dist');
await buildSiteSeo('site-dist');
// Version all first-party scripts as well as CSS so language-routing fixes replace cached scripts.
for (const file of ['index.html', 'index-en.html']) {
  let page = await readFile(`site-dist/${file}`, 'utf8');
  for (const script of ['language.js', 'app.js', 'report-viewer.js']) {
    const hash = createHash('sha256').update(await readFile(`site-dist/${script}`)).digest('hex').slice(0, 12);
    page = page.replace(`src="./${script}"`, `src="./${script}?v=${hash}"`);
  }
  await writeFile(`site-dist/${file}`, page);
}
await writeFile('site-dist/.nojekyll', '');
console.log('Site built with checksum-verified npm 0.2.3 bundle.');
