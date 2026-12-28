// Verificações estáticas das páginas geradas. Executar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPages, html, raw, esc } from '../src/render.mjs';
import { home } from '../src/content/site.mjs';
import { wordmark } from '../src/wordmark.mjs';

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
    // O Git no Windows pode trazer os arquivos com CRLF; isso não os torna desatualizados.
    assert.equal(readFileSync(fileFor(page.path), 'utf8').replace(/\r\n/g, '\n'), page.html, `${page.path} desatualizado; rode npm run build`);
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
    assert.ok(h1Text.trim().split(/\s+/).length >= 2 && /\p{L}{2}/u.test(h1Text), `h1 sem texto real: "${h1Text}"`);
    assert.doesNotMatch(doc.match(/<h1[^>]*>/)[0], /aria-hidden|\shidden/, 'h1 escondido da leitura');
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
    ['ink', 'paper'], ['mute', 'paper'], ['foil', 'paper'], ['alert', 'paper'],
    ['paper', 'night'], ['night-mute', 'night'], ['foil-light', 'night'],
    ['paper', 'ink'], ['paper', 'foil'],
  ];
  for (const [fg, bg] of pairs) {
    const r = ratio(token(fg), token(bg));
    assert.ok(r >= 4.5, `${fg} sobre ${bg}: ${r.toFixed(2)}`);
  }
});

// Identidade v3: palavra em SVG, balões e tipografia única.
for (const page of pages.filter((p) => ['/', '/en/'].includes(p.path))) {
  test(`${page.path}: o hero traz a palavra LUCAS em SVG e um canvas decorativo`, () => {
    const start = page.html.search(/<section[^>]*\sdata-liquid[\s>=]/);
    assert.ok(start >= 0, 'section com data-liquid');
    const hero = page.html.slice(start, page.html.indexOf('</section>', start));
    for (const [name, shape] of Object.entries(wordmark)) {
      const svg = (hero.match(/<svg[\s\S]*?<\/svg>/g) || []).find((s) => new RegExp(`class="[^"]*\\bword-${name}\\b`).test(s));
      assert.ok(svg, `falta o svg .word-${name}`);
      assert.ok(svg.includes(`viewBox="${shape.viewBox.join(' ')}"`), `viewBox de .word-${name}`);
      for (const { ch, d } of shape.letters) assert.ok(svg.includes(d), `letra ${ch} ausente em .word-${name}`);
      assert.match(svg, /class="[^"]*\bword-still\b/, `composição parada em .word-${name}`);
    }
    assert.match(hero, /<canvas[^>]*class="[^"]*\bliquid\b/);
    for (const attr of ['data-liquid-material', 'data-liquid-pause']) assert.match(hero, new RegExp(`<button[^>]*\\s${attr}[\\s>=]`), attr);
    assert.match(hero.match(/<button[^>]*\sdata-liquid-pause[^>]*>/)[0], /aria-pressed="false"/);
  });
}

test('todo canvas é invisível para leitores de tela', () => {
  for (const page of pages) for (const tag of page.html.match(/<canvas[^>]*>/g) || []) assert.match(tag, /aria-hidden="true"/, `${page.path}: ${tag}`);
});

test('os oito balões existem, com transparência, no quadro certo e dentro do peso', () => {
  const widths = { wide: { l: 2800, s: 1400 }, tall: { l: 1600, s: 800 } };
  for (const shape of ['wide', 'tall']) for (const material of ['vinyl', 'foil']) for (const size of ['l', 's']) {
    const name = `${shape}-${material}-${size}.webp`;
    const file = join(ROOT, 'assets/img/balloon', name);
    assert.ok(existsSync(file), `falta ${name}`);
    const data = readFileSync(file);
    const limit = size === 'l' ? 300 : 110;
    assert.ok(data.length <= limit * 1024, `${name}: ${(data.length / 1024).toFixed(1)} KB, teto ${limit} KB`);
    // Cabeçalho VP8X do WebP: sinal de alfa e dimensões.
    assert.equal(data.toString('latin1', 12, 16), 'VP8X', `${name}: sem cabeçalho estendido (alfa)`);
    assert.ok(data[20] & 0x10, `${name}: sem canal alfa`);
    const [w, h] = [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
    assert.equal(w, widths[shape][size], `${name}: largura`);
    const [, , vw, vh] = wordmark[shape].viewBox;
    assert.ok(Math.abs(h - (w * vh) / vw) <= 1, `${name}: ${w}x${h} não segue o viewBox ${vw}x${vh}`);
  }
});

test('nenhuma referência às fontes removidas, e as fontes citadas no CSS existem', () => {
  const removed = /\b(?:Anton|Inter)\b|Anonymous Pro|anton-\d|inter-\d|anonymous-pro/;
  const css = readFileSync(join(ROOT, 'assets/css/site.css'), 'utf8');
  const sources = [['assets/css/site.css', css], ...pages.map((p) => [p.path, p.html]),
    ...readdirSync(join(ROOT, 'assets/js')).map((f) => [f, readFileSync(join(ROOT, 'assets/js', f), 'utf8')])];
  for (const [name, text] of sources) assert.equal(text.match(removed)?.[0], undefined, name);
  assert.deepEqual(readdirSync(join(ROOT, 'assets/fonts')).filter((f) => /anton|inter|anonymous/i.test(f)), [], 'arquivos de fontes removidas');
  const urls = all(/url\(["']?([^"')]+)["']?\)/g, css).filter((u) => !/^(data:|#)/.test(u));
  assert.ok(urls.some((u) => u.includes('archivo-var.woff2')), 'Archivo não está no CSS');
  for (const url of urls) assert.ok(existsSync(url.startsWith('/') ? join(ROOT, url) : join(ROOT, 'assets/css', url)), `recurso do CSS inexistente: ${url}`);
});
