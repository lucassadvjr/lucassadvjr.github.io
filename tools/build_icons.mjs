// Gera favicon.ico, apple-touch-icon.png e as imagens Open Graph (pt/en) a partir de SVG.
// Uso: node tools/build_icons.mjs  (requer sharp e as fontes Bitter/Fira instaladas no sistema)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require('sharp'); } catch { sharp = require('/opt/npm-tools/node_modules/sharp'); }

const icon = readFileSync('favicon.svg');
const png32 = await sharp(icon, { density: 300 }).resize(32, 32).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(png32.length, 14); header.writeUInt32LE(22, 18);
writeFileSync('favicon.ico', Buffer.concat([header, png32]));
await sharp(icon, { density: 600 }).resize(180, 180).flatten({ background: '#f6f8f2' }).png().toFile('apple-touch-icon.png');

const og = (title, sub, verdict) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#f6f8f2"/>
  <g fill="#e1ecdb">${[0,1,2,3,4].map((i) => `<rect x="870" y="${120 + i * 96}" width="270" height="48"/>`).join('')}</g>
  <rect x="870" y="72" width="270" height="520" fill="none" stroke="#14231c" stroke-opacity=".25" stroke-dasharray="6 6"/>
  <g fill="none" stroke="#2337a6" stroke-width="7"><rect x="80" y="80" width="72" height="72" rx="6"/><path d="M100 98V136H118L140 104" stroke-width="10" stroke-linecap="square"/></g>
  <text x="176" y="130" font-family="Bitter" font-weight="700" font-size="36" fill="#14231c">Lucas Souza</text>
  <text font-family="Bitter" font-weight="800" font-size="78" fill="#14231c" letter-spacing="-2"><tspan x="80" y="300">${title[0]}</tspan><tspan x="80" y="386">${title[1]}</tspan></text>
  <text x="80" y="470" font-family="Fira Sans" font-size="30" fill="#46554d">${sub}</text>
  <g transform="rotate(-7 950 470)"><rect x="830" y="420" width="250" height="96" rx="8" fill="none" stroke="#2337a6" stroke-width="6"/><rect x="840" y="430" width="230" height="76" rx="4" fill="none" stroke="#2337a6" stroke-width="2"/>
  <text x="955" y="480" text-anchor="middle" font-family="Bitter" font-weight="800" font-size="34" fill="#2337a6" letter-spacing="3">${verdict}</text></g>
</svg>`;
await sharp(Buffer.from(og(['Software que mostra', 'a própria conta.'], 'Desenvolvedor back-end · Java · Spring Boot · Python', 'CONFERE'))).png().toFile('assets/img/og-pt.png');
await sharp(Buffer.from(og(['Software that', 'shows its work.'], 'Back-end developer · Java · Spring Boot · Python', 'VERIFIED'))).png().toFile('assets/img/og-en.png');
console.log('icons and og images written');
