import { buildSiteSeo } from './site-seo.mjs';
import { localizeSite } from './localize-site.mjs';
import { mkdir, rm, cp, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const url = 'https://cdn.jsdelivr.net/npm/@geekgravity/gravscope@0.2.5/dist/gravscope.modern.iife.js';
const expected = "aecd7fc29dffb181b5005da97506376d6ab53ec503602fe43a676b6dd08d4b5e";
const local = process.argv.includes('--local-bundle');
async function publishedBundle() {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Published bundle download failed: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}
const bytes = local ? await readFile('dist/gravscope.modern.iife.js') : await publishedBundle();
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
console.log('Site built with verified bundle:', local ? 'local candidate' : url);
