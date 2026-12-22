// Compare the public channels independently of any unreleased local work.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const github = 'https://api.github.com/repos/geekgravity-official/gravscope/';
const site = 'https://geekgravity-official.github.io/gravscope/';
async function get(url, format = 'text') {
  const headers = {};
  if (url.startsWith(github) && process.env.GITHUB_TOKEN) headers.authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  assert.ok(response.ok, url + ' HTTP ' + response.status);
  return response[format]();
}
const [pkg, release, zh, en] = await Promise.all([
  get('https://registry.npmjs.org/@geekgravity%2fgravscope/latest', 'json'),
  get(github + 'releases/latest', 'json'), get(site), get(site + 'index-en.html')
]);
assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
assert.equal(release.tag_name, 'v' + pkg.version, 'GitHub latest differs from npm ' + pkg.version);
const tagged = await get(github + 'contents/package.json?ref=' + release.tag_name, 'json');
assert.equal(JSON.parse(Buffer.from(tagged.content, 'base64')).version, pkg.version, 'Tag points to a different package');
for (const [lang, html] of [['zh', zh], ['en', en]]) {
  assert.ok(html.includes('v' + pkg.version + ' '), lang + ' page does not advertise ' + pkg.version);
  const app = html.match(/src="(\.\/app\.js[^"]*)"/)?.[1];
  assert.ok(app, 'Missing playground script on ' + lang);
  const js = await get(new URL(app, site).href);
  assert.ok(js.includes('@geekgravity/gravscope@' + pkg.version + '/dist/'), 'Stale CDN snippet on ' + lang);
}
const hash = async url => createHash('sha256').update(Buffer.from(await get(url, 'arrayBuffer'))).digest('hex');
const bundle = '@geekgravity/gravscope@' + pkg.version + '/dist/gravscope.modern.iife.js';
const [pages, jsdelivr, unpkg] = await Promise.all([
  hash(site + 'vendor/gravscope.modern.iife.js'), hash('https://cdn.jsdelivr.net/npm/' + bundle), hash('https://unpkg.com/' + bundle)
]);
assert.equal(pages, jsdelivr, 'Pages and jsDelivr differ');
assert.equal(pages, unpkg, 'Pages and unpkg differ');
console.log('Verified npm, GitHub release and tag, bilingual Pages and both CDNs:', pkg.version, pages);
