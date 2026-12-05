// Verificações estáticas das páginas geradas. Executar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPages, html, raw, esc } from '../src/render.mjs';
import { home } from '../src/content/site.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = allPages();
const fileFor = (url) => {
  const clean = url.split('#')[0].split('?')[0];
  return clean.endsWith('/') ? join(ROOT, clean, 'index.html') : join(ROOT, clean);
};
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);

test('o template escapa interpolações e preserva raw()', () => {
  assert.equal(String(html`<p>${'<script>"x"</script>'}</p>`), '<p>&lt;script&gt;&quot;x&quot;&lt;/script&gt;</p>');
  assert.equal(String(html`<p>${raw('<b>ok</b>')}</p>`), '<p><b>ok</b></p>');
  assert.equal(esc("a'b&c"), 'a&#39;b&amp;c');
});

test('os arquivos gerados estão atualizados em relação a src/', () => {
  for (const page of pages) {
    assert.ok(existsSync(fileFor(page.path)), `falta ${page.path}; rode npm run build`);
    assert.equal(readFileSync(fileFor(page.path), 'utf8'), page.html, `${page.path} desatualizado; rode npm run build`);
  }
});

for (const page of pages) {
  const doc = page.html;
  test(`${page.path}: estrutura, SEO e acessibilidade básica`, () => {
    assert.match(doc, /^<!doctype html>\n<html lang="(pt-BR|en)">/);
    assert.equal(all(/<h1[\s>]/g, doc).length, 1, 'exatamente um h1');
    const title = doc.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(title.length >= 20 && title.length <= 90, `título com ${title.length} caracteres`);
    const description = doc.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(description.length >= 70 && description.length <= 175, `descrição com ${description.length} caracteres`);
    if (!page.noindex) {
      assert.match(doc, /<link rel="canonical" href="https:\/\/lucassadvjr\.github\.io\//);
      assert.match(doc, /hreflang="pt-BR"/);
      assert.match(doc, /hreflang="en"/);
    }
    // Hierarquia: nenhum salto de nível de título.
    const levels = all(/<h([1-6])[\s>]/g, doc).map(Number);
    levels.reduce((prev, cur) => { assert.ok(cur <= prev + 1, `salto de h${prev} para h${cur}`); return cur; }, 0);
    // Imagens: alt, dimensões e arquivos existentes.
    for (const tag of doc.match(/<img [^>]+>/g) || []) {
      assert.match(tag, / alt="[^"]+"/, `img sem alt: ${tag}`);
      assert.match(tag, / width="\d+" height="\d+"/, `img sem dimensões: ${tag}`);
    }
    // IDs únicos.
    const ids = all(/ id="([^"]+)"/g, doc);
    assert.equal(new Set(ids).size, ids.length, 'ids duplicados');
    // Links e recursos internos apontam para arquivos existentes.
    const refs = [...all(/(?:href|src)="(\/[^"]*)"/g, doc), ...all(/srcset="([^"]+)"/g, doc).flatMap((s) => s.split(',').map((x) => x.trim().split(' ')[0]))];
    for (const ref of refs) assert.ok(existsSync(fileFor(ref)), `recurso inexistente: ${ref}`);
    // Âncoras internas existem na página de destino.
    for (const ref of all(/href="(\/[^"#]*#[^"]+)"/g, doc).concat(all(/href="(#[^"]+)"/g, doc))) {
      const [path, hash] = ref.split('#');
      const target = path ? readFileSync(fileFor(path), 'utf8') : doc;
      assert.ok(target.includes(`id="${hash}"`), `âncora inexistente: ${ref}`);
    }
    // Links externos não vazam window.opener e o JSON-LD é válido.
    for (const tag of doc.match(/<a [^>]*href="https?:[^"]+"[^>]*>/g) || []) {
      if (!/rel="canonical"/.test(tag)) assert.match(tag, /rel="noopener"/, `link externo sem noopener: ${tag}`);
    }
    const ld = doc.match(/<script type="application\/ld\+json">(.+?)<\/script>/s);
    if (ld) JSON.parse(ld[1]);
    const h1Text = doc.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '');
    assert.doesNotMatch(h1Text, /\S(?:que|that)\b|mostraa|showsits/, `h1 sem espaços entre linhas: ${h1Text}`);
    assert.doesNotMatch(doc, /lorem ipsum|\bTODO\b|>undefined<|\[object Object\]/);
  });
}

test('sitemap e robots cobrem as páginas indexáveis', () => {
  const sitemap = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  for (const page of pages.filter((p) => !p.noindex)) assert.ok(sitemap.includes(`<loc>https://lucassadvjr.github.io${page.path}</loc>`), page.path);
  assert.match(readFileSync(join(ROOT, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/lucassadvjr\.github\.io\/sitemap\.xml/);
});

test('português e inglês têm a mesma estrutura de conteúdo', () => {
  const shape = (o) => (Array.isArray(o) ? o.map(shape) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).map((k) => [k, shape(o[k])])) : typeof o);
  const pt = shape(home.pt); const en = shape(home.en);
  delete pt.printout.verdicts; delete en.printout.verdicts;
  assert.deepEqual(pt, en);
});

// Contraste WCAG 2.2 dos pares de cor usados para texto.
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
test('pares de cor de texto atingem contraste AA', () => {
  const css = readFileSync(join(ROOT, 'assets/css/site.css'), 'utf8');
  const token = (name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))[1];
  const pairs = [
    ['paper', 'void'], ['paper', 'void-2'], ['mute', 'void'], ['mute', 'void-2'], ['mute', 'void-3'], ['signal', 'void'], ['signal', 'void-2'], ['warn', 'void'],
    ['ink', 'sheet'], ['ink-2', 'sheet'], ['ink-2', 'band'], ['stamp', 'sheet'], ['alert', 'band'],
  ];
  for (const [fg, bg] of pairs) {
    const r = ratio(token(fg), token(bg));
    assert.ok(r >= 4.5, `${fg} sobre ${bg}: ${r.toFixed(2)}`);
  }
  assert.ok(ratio('#ffffff', token('signal-fill')) >= 4.5, 'texto branco no botão');
});
