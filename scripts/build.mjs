// Gera as páginas HTML estáticas, o sitemap e o robots.txt a partir de src/.
// Sem dependências: node scripts/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPages } from '../src/render.mjs';
import { SITE_URL } from '../src/content/site.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DATE = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);

export function outputPath(path) {
  return path.endsWith('/') ? join(ROOT, path, 'index.html') : join(ROOT, path);
}

const pages = allPages();
for (const page of pages) {
  const file = outputPath(page.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page.html);
  console.log('wrote', page.path);
}

const urls = pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE_URL}${p.path}</loc><lastmod>${BUILD_DATE}</lastmod></url>`);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log('wrote sitemap.xml, robots.txt');
