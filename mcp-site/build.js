// Writes every page as static HTML into dist/, and copies public/ alongside.
// Run: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/catalog.js';
import {
  homePage, catalogPage, productPage, quotePage, thanksPage, aiPage, privacyPage, notFoundPage, allProductKeys,
} from './lib/render.js';

const DIST = path.join(ROOT, 'dist');

function write(rel, html) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

export function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });

  write('index.html', homePage());
  write('products/index.html', catalogPage());
  const keys = allProductKeys();
  for (const slug of keys) write(`products/${slug}/index.html`, productPage(slug));
  write('quote/index.html', quotePage());
  write('thank-you/index.html', thanksPage());
  write('ai/index.html', aiPage());
  write('privacy/index.html', privacyPage());
  write('404.html', notFoundPage());

  return { pages: 7 + keys.length, products: keys.length };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('build.js')) {
  const r = build();
  console.log(`Built ${r.pages} pages (${r.products} products) into dist/`);
}
