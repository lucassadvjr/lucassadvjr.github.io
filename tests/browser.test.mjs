// Testes no navegador (Chromium ou Edge via Playwright). Executar: npm run test:browser
// Requer o pacote playwright, fora do repositório: PLAYWRIGHT_PATH aponta para a pasta dele
// (…/node_modules/playwright). Navegador: CHROME_PATH, o Chrome do Linux ou o Edge do Windows.
// Sem o pacote, os testes são ignorados.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
let chromium;
for (const id of [process.env.PLAYWRIGHT_PATH, 'playwright', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)) {
  try { ({ chromium } = require(id)); break; } catch { /* tenta o próximo */ }
}
// Caminho informado e quebrado é erro de configuração, não motivo para ignorar tudo em silêncio.
if (process.env.PLAYWRIGHT_PATH && !chromium) throw new Error(`playwright não encontrado em PLAYWRIGHT_PATH=${process.env.PLAYWRIGHT_PATH}`);

const PAGES = ['/', '/en/', '/projetos/revisor-nfe/', '/projetos/geosafra/', '/projetos/ecommerce-api/', '/en/projects/revisor-nfe/', '/en/projects/geosafra/', '/en/projects/ecommerce-api/', '/404.html'];
const HOMES = ['/', '/en/'];
const LINUX_CHROME = '/usr/bin/google-chrome';

let server; let base; let browser;
before(async () => {
  if (!chromium) return;
  server = await serve();
  base = `http://localhost:${server.address().port}`;
  const executablePath = process.env.CHROME_PATH || (existsSync(LINUX_CHROME) ? LINUX_CHROME : undefined);
  const windows = process.platform === 'win32';
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : windows ? { channel: 'msedge' } : {}),
    args: ['--ignore-gpu-blocklist', windows ? '--use-angle=d3d11' : '--enable-unsafe-swiftshader'],
  });
});
after(async () => { await browser?.close(); server?.closeAllConnections(); server?.close(); });

/** Abre um contexto isolado, executa fn e sempre fecha. */
async function withPage(options, fn) {
  const context = await browser.newContext(options);
  try { return await fn(await context.newPage(), context); } finally { await context.close(); }
}
/** Executa fn para cada item, com no máximo `limit` páginas abertas ao mesmo tempo. */
async function each(items, limit, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: limit }, async () => { while (queue.length) await fn(queue.shift()); }));
}
function watchProblems(page) {
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) problems.push(`externa: ${r.url()}`); });
  return problems;
}
const liquidOn = (page) => page.waitForSelector('.hero.liquid-on', { state: 'attached', timeout: 15000 });

/** A composição parada está de fato pintada? (caixa com área, sem display/visibility/opacity escondendo) */
const stillVisible = () => [...document.querySelectorAll('.hero .word-still')].some((el) => {
  const box = el.getBoundingClientRect();
  if (box.width < 50 || box.height < 20 || getComputedStyle(el).visibility !== 'visible') return false;
  for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || Number(s.opacity) < 0.8) return false; }
  return true;
});
/** Textos de <main> que o visitante não veria: transparentes, invisíveis ou sem caixa. */
const hiddenTexts = () => {
  const out = [];
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('script, style, noscript, svg, [hidden], [aria-hidden="true"], .sr-only, [role="status"]')) continue;
    let bad = getComputedStyle(el).visibility !== 'visible' || el.getClientRects().length === 0;
    for (let n = el; n && !bad; n = n.parentElement) bad = Number(getComputedStyle(n).opacity) < 0.8;
    if (bad) out.push(node.data.trim().slice(0, 60));
  }
  return out;
};

describe('navegador', { skip: !chromium && 'playwright indisponível', concurrency: 4 }, () => {
  test('páginas carregam sem erros de console nem requisições externas', async () => {
    await each(PAGES, 3, (path) => withPage({}, async (page) => {
      const problems = watchProblems(page);
      await page.goto(base + path, { waitUntil: 'networkidle' });
      assert.deepEqual(problems, [], path);
    }));
  });

  test('sem rolagem horizontal de 320 a 1440 px', async () => {
    await each([320, 390, 768, 1024, 1440], 3, (width) => withPage({ viewport: { width, height: 900 } }, async (page) => {
      for (const path of PAGES) {
        await page.goto(base + path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(overflow <= 0, `${path} em ${width}px transborda ${overflow}px`);
        const paper = await page.evaluate(() => { const el = document.querySelector('.paper'); return el ? el.scrollWidth - el.clientWidth : 0; });
        assert.ok(paper <= 0, `${path} em ${width}px: memória de cálculo transborda ${paper}px`);
        // overflow: hidden/clip na página esconderia o problema acima: nenhum texto pode passar da borda.
        const cut = await page.evaluate(() => {
          const limit = document.documentElement.clientWidth + 1;
          return [...document.querySelectorAll('main :is(h1, h2, h3, p, li, dt, dd, a, button)')].filter((el) => {
            const r = el.getBoundingClientRect();
            if (!r.width || r.right <= limit || el.closest('[aria-hidden="true"], .sr-only')) return false;
            for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return false;
            return true;
          }).map((el) => el.textContent.trim().slice(0, 40));
        });
        assert.deepEqual(cut, [], `${path} em ${width}px: texto passa da borda direita`);
      }
    }));
  });

  test('teclado: link de pular aparece primeiro e o foco é visível', async () => {
    await withPage({}, async (page) => {
      await page.goto(base + '/');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        const style = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth}`; });
        assert.notEqual(style.split(' ')[0], 'none', `foco invisível no ${i + 2}º Tab`);
        assert.notEqual(style.split(' ')[1], '0px', `foco sem espessura no ${i + 2}º Tab`);
      }
    });
  });

  const still = {
    'movimento reduzido': { context: { reducedMotion: 'reduce' } },
    'sem JavaScript': { context: { javaScriptEnabled: false } },
    'WebGL bloqueado': {
      context: {},
      init: () => {
        for (const C of [HTMLCanvasElement, window.OffscreenCanvas].filter(Boolean)) {
          const original = C.prototype.getContext;
          C.prototype.getContext = function getContext(type, ...rest) { return /webgl|webgpu/.test(type) ? null : original.call(this, type, ...rest); };
        }
      },
    },
  };
  for (const [name, { context: options, init }] of Object.entries(still)) {
    test(`${name}: composição parada e conteúdo completo, sem carregador`, async () => {
      await each(HOMES, 2, (path) => withPage(options, async (page) => {
        const problems = watchProblems(page);
        if (init) await page.addInitScript(init);
        await page.goto(base + path, { waitUntil: 'networkidle' });
        await page.waitForTimeout(500); // tempo para um liquid-on indevido aparecer
        assert.equal(await page.locator('.hero.liquid-on').count(), 0, `${path}: líquido ligado`);
        assert.equal(await page.evaluate(stillVisible), true, `${path}: .word-still não está visível`);
        assert.deepEqual(await page.evaluate(hiddenTexts), [], `${path}: textos escondidos`);
        assert.equal(await page.$$eval('.loader', (els) => els.some((el) => getComputedStyle(el).display !== 'none')), false, `${path}: carregador`);
        assert.deepEqual(problems, [], path);
      }));
    });
  }

  test('execução normal: líquido liga, esconde a composição parada e nada fica invisível', async () => {
    await each(HOMES, 2, (path) => withPage({ viewport: { width: 1440, height: 900 } }, async (page) => {
      const problems = watchProblems(page);
      await page.goto(base + path);
      await liquidOn(page);
      await page.waitForFunction(`!(${stillVisible})()`, null, { timeout: 3000 });
      await page.mouse.move(400, 450);
      await page.mouse.move(900, 450, { steps: 12 });
      await page.waitForTimeout(300);
      assert.deepEqual(await page.evaluate(hiddenTexts), [], `${path}: textos escondidos sem rolar`);
      assert.deepEqual(problems, [], path);
    }));
  });

  test('perda de contexto WebGL traz a composição parada de volta', async () => {
    await withPage({ viewport: { width: 1440, height: 900 } }, async (page) => {
      await page.goto(base + '/');
      await liquidOn(page);
      const lost = await page.evaluate(() => {
        const canvas = document.querySelector('canvas.liquid');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        const ext = gl?.getExtension('WEBGL_lose_context');
        ext?.loseContext();
        return Boolean(ext);
      });
      assert.ok(lost, 'não foi possível simular a perda de contexto');
      await page.waitForFunction(stillVisible, null, { timeout: 3000 });
      assert.equal(await page.locator('.hero.liquid-on').count(), 0);
    });
  });

  test('botão de pausa funciona pelo teclado e congela o líquido', async () => {
    await withPage({ viewport: { width: 1280, height: 800 } }, async (page) => {
      await page.goto(base + '/');
      await liquidOn(page);
      const pressed = () => page.getAttribute('[data-liquid-pause]', 'aria-pressed');
      const focused = () => page.evaluate(() => document.activeElement.matches('[data-liquid-pause]'));
      const shot = () => page.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 800 } });
      const sweep = async () => { await page.mouse.move(300, 380); await page.mouse.move(900, 420, { steps: 10 }); };
      for (let i = 0; i < 40 && !(await focused()); i += 1) await page.keyboard.press('Tab');
      assert.ok(await focused(), 'o botão de pausa não é alcançado com Tab');
      assert.equal(await pressed(), 'false');
      await sweep();
      await page.keyboard.press('Enter');
      assert.equal(await pressed(), 'true');
      await page.waitForTimeout(400);
      const frozen = await shot();
      await page.waitForTimeout(500);
      assert.ok(frozen.equals(await shot()), 'a imagem continua mudando em pausa');
      await page.keyboard.press('Space');
      assert.equal(await pressed(), 'false');
      await sweep();
      await page.waitForTimeout(400);
      assert.ok(!frozen.equals(await shot()), 'o líquido não voltou a se mover');
    });
  });

  test('o líquido não bloqueia a rolagem por toque', async () => {
    await withPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (page, context) => {
      await page.goto(base + '/');
      await liquidOn(page);
      const style = await page.$eval('canvas.liquid', (el) => ({ pointer: getComputedStyle(el).pointerEvents, touch: getComputedStyle(el).touchAction }));
      assert.equal(style.pointer, 'none');
      assert.notEqual(style.touch, 'none');
      const blocked = await page.$$eval('.hero, .hero *', (els) => els.filter((el) => /^(none|pan-x)$/.test(getComputedStyle(el).touchAction)).length);
      assert.equal(blocked, 0, 'touch-action bloqueia a rolagem dentro do hero');
      // Toques reais pelo protocolo do navegador: respeitam touch-action e preventDefault.
      const cdp = await context.newCDPSession(page);
      const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] });
      await touch('touchStart', 600);
      for (let y = 580; y >= 200; y -= 20) { await touch('touchMove', y); await page.waitForTimeout(16); }
      await touch('touchEnd');
      await page.waitForTimeout(300);
      assert.ok(await page.evaluate(() => scrollY) > 200, 'o gesto sobre a palavra não rolou a página');
    });
  });

  test('textos do hero não cobrem a palavra', async () => {
    await each([[320, 640], [390, 844], [768, 1024], [1366, 640], [1440, 900]], 3, ([width, height]) => withPage({ viewport: { width, height } }, async (page) => {
      for (const path of HOMES) {
        await page.goto(base + path);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        const result = await page.evaluate(() => {
          const svg = [...document.querySelectorAll('.hero-stage svg.word')].filter((el) => el.getBoundingClientRect().width > 0);
          if (svg.length !== 1) return { svgs: svg.length };
          // Caixa das letras: o viewBox sem a folga de 60 unidades reservada ao balão.
          const vb = svg[0].viewBox.baseVal;
          const m = svg[0].getScreenCTM();
          const at = (x, y) => new DOMPoint(x, y).matrixTransform(m);
          const a = at(vb.x + 60, vb.y + 60); const b = at(vb.x + vb.width - 60, vb.y + vb.height - 60);
          const hits = []; let texts = 0;
          const check = (rect, label) => { if (rect.width > 1 && rect.height > 1) { texts += 1; if (rect.left < b.x - 1 && rect.right > a.x + 1 && rect.top < b.y - 1 && rect.bottom > a.y + 1) hits.push(label); } };
          const visible = (el) => { if (getComputedStyle(el).visibility !== 'visible') return false; for (let n = el; n; n = n.parentElement) { const r = n.getBoundingClientRect(); if (r.width <= 1 && r.height <= 1) return false; } return true; };
          const walker = document.createTreeWalker(document.querySelector('.hero-ui'), NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (!node.data.trim() || !visible(node.parentElement)) continue;
            const range = document.createRange(); range.selectNodeContents(node);
            for (const r of range.getClientRects()) check(r, node.data.trim().slice(0, 40));
          }
          for (const el of document.querySelectorAll('.hero-ui :is(a, button)')) if (visible(el)) check(el.getBoundingClientRect(), `controle: ${el.textContent.trim().slice(0, 40)}`);
          return { svgs: 1, texts, hits, inside: a.x >= 0 && b.x <= innerWidth && b.x - a.x > innerWidth * 0.4 };
        });
        const where = `${path} em ${width}x${height}`;
        assert.equal(result.svgs, 1, `${where}: exatamente um svg da palavra visível`);
        assert.ok(result.texts > 0, `${where}: nenhum texto no .hero-ui`);
        assert.ok(result.inside, `${where}: palavra cortada ou pequena demais`);
        assert.deepEqual(result.hits, [], `${where}: textos sobre a palavra`);
      }
    }));
  });
});

// Fora do bloco paralelo: a medição não disputa CPU com as outras páginas.
test('estabilidade visual e LCP medidos localmente', { skip: !chromium && 'playwright indisponível' }, async () => {
  await withPage({ viewport: { width: 390, height: 844 } }, async (page) => {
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
  });
});
