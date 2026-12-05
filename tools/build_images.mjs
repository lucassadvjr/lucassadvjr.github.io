// Gera versões WebP responsivas das capturas usadas no site.
// Uso: node tools/build_images.mjs  (requer o pacote sharp disponível no ambiente)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require('sharp'); } catch { sharp = require('/opt/npm-tools/node_modules/sharp'); }

const jobs = [
  ['tools/source-images/my-profile-img.jpg', 'lucas-souza', [360, 720], { left: 150, top: 120, width: 760, height: 950 }],
  ['tools/source-images/Dashboard.png', 'erp-dashboard', [800, 1600]],
  ['tools/source-images/Home.png', 'lookfashion-home', [800, 1600]],
];
mkdirSync('assets/img/work', { recursive: true });
for (const [src, name, widths, crop] of jobs) {
  for (const w of widths) {
    let img = sharp(src);
    if (crop) img = img.extract(crop);
    const info = await img.resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toFile(`assets/img/work/${name}-${w}.webp`);
    console.log(name, w, info.width + 'x' + info.height, Math.round(info.size / 1024) + 'KB');
  }
}
