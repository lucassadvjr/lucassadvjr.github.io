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
await sharp(icon, { density: 600 }).resize(180, 180).flatten({ background: '#05070d' }).png().toFile('apple-touch-icon.png');

const digits = () => { let out = ''; let seed = 7; for (let y = 40; y < 630; y += 26) for (let x = 20; x < 1200; x += 22) { seed = (seed * 9301 + 49297) % 233280; const r = seed / 233280; if (r < 0.42) continue; const check = x > 760 && x < 1120 && y > 360 && y < 560 && r > 0.6; out += `<text x="${x}" y="${y}" font-family="Anonymous Pro" font-size="17" fill="${check ? '#6e84ff' : '#edece6'}" fill-opacity="${check ? 0.95 : (r - 0.42) * 0.35}">${check ? '✓' : '0123456789%=+$'[Math.floor(r * 140) % 14]}</text>`; } return out; };
const og = (lines, sub) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#05070d"/>${digits()}
  <rect x="0" y="380" width="1200" height="250" fill="url(#f)"/><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d" stop-opacity="0"/><stop offset="1" stop-color="#05070d"/></linearGradient></defs>
  <g fill="none" stroke="#ffffff" stroke-width="5"><rect x="64" y="56" width="52" height="52" rx="4"/><path d="M79 70V97H92L106 78" stroke-width="7" stroke-linecap="square"/></g>
  <text x="134" y="94" font-family="Inter" font-weight="600" font-size="28" fill="#edece6">Lucas Souza</text>
  <text font-family="Anton" font-size="116" fill="#edece6"><tspan x="60" y="300">${lines[0]}</tspan><tspan x="60" y="430" fill="#6e84ff">${lines[1]}</tspan></text>
  <text x="64" y="540" font-family="Anonymous Pro" font-size="28" fill="#a3a8b4">${sub}</text>
</svg>`;
await sharp(Buffer.from(og(['SOFTWARE QUE MOSTRA', 'A PRÓPRIA CONTA.'], 'Desenvolvedor back-end — Java, Spring Boot, Python'))).png().toFile('assets/img/og-pt.png');
await sharp(Buffer.from(og(['SOFTWARE THAT', 'SHOWS ITS WORK.'], 'Back-end developer — Java, Spring Boot, Python'))).png().toFile('assets/img/og-en.png');
console.log('icons and og images written');
