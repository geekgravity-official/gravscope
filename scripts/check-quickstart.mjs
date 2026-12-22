import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';

// Execute the same copyable initialization block from each published surface.
const read = path => readFileSync(path, 'utf8');
const website = read('site/index.html').match(/<pre id="import-code">([\s\S]*?)<\/pre>/)[1];
const header = "import GravScope from '@geekgravity/gravscope/modern';";
assert.ok(website.startsWith(header));
for (const path of ['README.md', 'README.zh-CN.md']) {
  const snippet = read(path).match(/```ts\n([\s\S]*?)\n```/)[1];
  assert.equal(snippet, website, path + ' quick start has drifted');
}
const window = new Window({ url: 'https://example.test/' });
try {
  window.eval(read('dist/gravscope.modern.iife.js'));
  window.eval(website.slice(header.length));
  await new Promise(resolve => setTimeout(resolve, 50));
  const root = window.document.querySelector('gravscope-root');
  assert.equal(root?.shadowRoot.querySelector('.gc-panel')?.hidden, false, 'Panel should stay open');
  window.GravScope.current.destroy();
  assert.equal(window.document.querySelector('gravscope-root'), null);
  console.log('Both READMEs and website open the console and allow separate cleanup.');
} finally {
  await window.happyDOM.close();
}
