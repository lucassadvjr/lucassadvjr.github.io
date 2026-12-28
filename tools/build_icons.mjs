// Gera favicon.ico, apple-touch-icon.png e as imagens Open Graph (pt/en) na identidade v3.
// Uso: BALLOON_TOOLS=<pasta que contém node_modules com sharp e fontkit> node tools/build_icons.mjs [icons|og]
// As imagens Open Graph dependem de assets/img/balloon/wide-foil-l.webp (tools/build_balloons.mjs).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { wordmark } from '../src/wordmark.mjs';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
async function load(name) {
  for (const dir of [process.env.BALLOON_TOOLS, '/opt/npm-tools', '.'].filter(Boolean)) {
    let file;
    try { file = createRequire(join(resolve(dir), 'x.js')).resolve(name); } catch { continue; }
    return import(pathToFileURL(file).href); // import() serve para pacotes CommonJS e ES
  }
  throw new Error(`${name} não encontrado; indique BALLOON_TOOLS`);
}
const sharp = (await load('sharp')).default;
const only = process.argv[2];

async function icons() {
  const icon = readFileSync('favicon.svg');
  const png32 = await sharp(icon, { density: 300 }).resize(32, 32).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(png32.length, 14); header.writeUInt32LE(22, 18);
  writeFileSync('favicon.ico', Buffer.concat([header, png32]));
  // O iOS arredonda o ícone: fundo branco inteiro, com a mancha afastada das bordas.
  const mark = await sharp(icon, { density: 600 }).resize(148, 148).png().toBuffer();
  await sharp({ create: { width: 180, height: 180, channels: 3, background: '#ffffff' } })
    .composite([{ input: mark, left: 16, top: 16 }]).png().toFile('apple-touch-icon.png');
}

const W = 1200; const H = 630;
const S = 2; // desenha no dobro e reduz: bordas limpas
const WORD = { x: 24, width: 1152, y: 150 };
const scale = WORD.width / wordmark.wide.viewBox[2];

const fontkit = only === 'icons' ? null : await load('fontkit');
/** Texto em curvas, a partir da própria Archivo do site: não depende de fonte instalada. */
function textPath(text, size, x, y, axes) {
  const font = fontkit.openSync('assets/fonts/archivo-var.woff2').getVariation(axes);
  const k = size / font.unitsPerEm;
  const run = font.layout(text);
  let pen = 0; let out = '';
  run.glyphs.forEach((glyph, i) => {
    out += `<path transform="translate(${x + pen * k} ${y}) scale(${k} ${-k})" d="${glyph.path.toSVG()}"/>`;
    pen += run.positions[i].xAdvance;
  });
  return out;
}

async function og(file, role) {
  const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
  const letters = wordmark.wide.letters.map((l) => `<path d="${l.d}"/>`).join('');
  const flat = svg(`<rect width="${W}" height="${H}" fill="#ffffff"/><g fill="#0a0a0a"><g transform="translate(${WORD.x} ${WORD.y}) scale(${scale})">${letters}</g>${textPath(role, 34, WORD.x + 60 * scale, 570, { wght: 500, wdth: 100 })}</g>`);
  // Mancha: círculos fundidos por desfoque e limiar, como o líquido do hero.
  const drops = [[560, 250, 150], [690, 300, 165], [800, 215, 105], [455, 330, 82], [905, 330, 74], [800, 478, 24], [440, 462, 19], [640, 425, 70]];
  const blob = svg(`<filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="20"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 40 -19"/></filter><g filter="url(#g)">${drops.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`);
  const balloon = await sharp('assets/img/balloon/wide-foil-l.webp').resize({ width: WORD.width * S }).png().toBuffer();
  const inside = await sharp({ create: { width: W * S, height: H * S, channels: 4, background: '#000000' } })
    .composite([{ input: balloon, left: WORD.x * S, top: WORD.y * S }, { input: await sharp(blob).png().toBuffer(), blend: 'dest-in' }]).png().toBuffer();
  const full = await sharp(flat).composite([{ input: inside }]).png().toBuffer();
  await sharp(full).resize(W, H).flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toFile(file);
}

if (only !== 'og') await icons();
if (only !== 'icons') {
  await og('assets/img/og-pt.png', 'Lucas Souza, desenvolvedor back-end. Java, Spring Boot e Python.');
  await og('assets/img/og-en.png', 'Lucas Souza, back-end developer. Java, Spring Boot and Python.');
}
console.log('ícones e imagens Open Graph gerados');
