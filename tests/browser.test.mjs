// Testes no navegador (Chromium via Playwright). Executar: npm run test:browser
// Requer o pacote playwright e um Chromium. Se não estiverem disponíveis, os testes são ignorados.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
for (const id of ['playwright', '/opt/npm-tools/node_modules/playwright']) {
  try { ({ chromium } = require(id)); break; } catch { /* tenta o próximo */ }
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain' };
const PAGES = ['/', '/en/', '/projetos/revisor-nfe/', '/projetos/geosafra/', '/projetos/ecommerce-api/', '/en/projects/revisor-nfe/', '/en/projects/geosafra/', '/en/projects/ecommerce-api/'];

let server; let base; let browser;
before(async () => {
  if (!chromium) return;
  server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = join(ROOT, path);
    try {
      if (!(await stat(file)).isFile()) throw new Error();
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404, { 'content-type': TYPES['.html'] });
      res.end(await readFile(join(ROOT, '404.html')));
    }
  }).listen(0);
  base = `http://localhost:${server.address().port}`;
  const executablePath = process.env.CHROME_PATH || (await stat('/usr/bin/google-chrome').then(() => '/usr/bin/google-chrome', () => undefined));
  browser = await chromium.launch({ executablePath });
});
after(async () => { await browser?.close(); server?.close(); });

const skip = () => !chromium && 'playwright indisponível';

test('páginas carregam sem erros de console nem requisições externas', { skip: skip() }, async () => {
  for (const path of PAGES) {
    const page = await browser.newPage();
    const problems = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(String(e)));
    page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) problems.push(`externa: ${r.url()}`); });
    await page.goto(base + path, { waitUntil: 'networkidle' });
    assert.deepEqual(problems, [], path);
    await page.close();
  }
});

test('sem rolagem horizontal de 320 a 1440 px', { skip: skip() }, async () => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const path of PAGES) {
      await page.goto(base + path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `${path} em ${width}px transborda ${overflow}px`);
      const paper = await page.evaluate(() => { const el = document.querySelector('.paper'); return el ? el.scrollWidth - el.clientWidth : 0; });
      assert.ok(paper <= 0, `${path} em ${width}px: memória de cálculo transborda ${paper}px`);
    }
    await page.close();
  }
});

test('teclado: link de pular aparece primeiro e o foco é visível', { skip: skip() }, async () => {
  const page = await browser.newPage();
  await page.goto(base + '/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const style = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth}`; });
    assert.notEqual(style.split(' ')[0], 'none', `foco invisível no ${i + 2}º Tab`);
  }
  await page.close();
});

test('movimento reduzido e ausência de JavaScript mostram o conteúdo completo, sem carregador', { skip: skip() }, async () => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    await page.goto(base + '/');
    const opacities = await page.$$eval('.printout tbody tr, .printout .stamp, .hero-title .line > span, .manifesto .w > span', (els) => els.map((el) => getComputedStyle(el).opacity));
    assert.ok(opacities.every((o) => Number(o) > 0.8), JSON.stringify(options));
    const shifted = await page.$$eval('.hero-title .line > span', (els) => els.some((el) => getComputedStyle(el).transform !== 'none'));
    assert.equal(shifted, false, `título deslocado com ${JSON.stringify(options)}`);
    assert.equal(await page.$eval('.loader', (el) => getComputedStyle(el).display), 'none');
    await context.close();
  }
});

test('estabilidade visual e LCP medidos localmente', { skip: skip() }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3500);
  const metrics = await page.evaluate(() => new Promise((resolve) => {
    let cls = 0; let lcp = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => resolve({ cls, lcp }), 300);
  }));
  console.log(`# local (sem limitação de rede/CPU): CLS=${metrics.cls.toFixed(4)} LCP=${Math.round(metrics.lcp)}ms`);
  assert.ok(metrics.cls < 0.1, `CLS ${metrics.cls}`);
  await page.close();
});
