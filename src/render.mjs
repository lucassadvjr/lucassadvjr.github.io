// Templates do site (v3 "Líquido"). Funções puras: dados → HTML.
import { SITE_URL, person, ui, home } from './content/site.mjs';
import { projects, lab } from './content/projects.mjs';
import { wordmark } from './wordmark.mjs';
import { ink } from './ink.mjs';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Template literal que escapa interpolações, exceto valores marcados com raw(). */
class Raw { constructor(v) { this.v = v; } toString() { return this.v; } }
export const raw = (v) => new Raw(v);
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    const piece = Array.isArray(v) ? v.map((x) => (x instanceof Raw ? x.v : esc(x))).join('')
      : v instanceof Raw ? v.v : v === false || v == null ? '' : esc(v);
    out += piece + strings[i + 1];
  });
  return raw(out);
}

export const routes = {
  home: { pt: '/', en: '/en/' },
  case: (slug) => ({ pt: `/projetos/${slug}/`, en: `/en/projects/${slug}/` }),
};

const external = (href, label, name = '') => html`<a href="${href}" rel="noopener"${name ? html` aria-label="${label}: ${name}"` : ''}>${label}</a>`;

/** Proporção em que a palavra passa de uma linha para LU/CAS. A mesma condição está em site.css. */
/** Borda líquida que abre a área preta do fim da página. */
const inkEdge = html`<svg class="ink-edge" viewBox="0 0 1440 150" preserveAspectRatio="xMinYMax slice" aria-hidden="true" focusable="false"><path d="M0 151V120C70 110 122 130 196 126C258 122 270 88 260 60C250 30 272 8 302 9C334 10 348 40 337 68C327 96 352 118 412 122C520 129 640 104 760 111C850 116 936 136 992 114C1042 94 1034 64 1062 45C1094 24 1138 36 1141 68C1144 98 1180 115 1242 117C1320 119 1382 100 1440 101V151Z"/><path d="M388 20C398 14 409 18 408 29C407 42 391 56 382 50C374 45 379 26 388 20ZM1178 24C1188 16 1202 20 1201 33C1200 49 1180 66 1170 59C1161 52 1167 33 1178 24ZM1224 6C1229 3 1235 5 1235 11C1234 18 1226 24 1222 21C1218 18 1219 9 1224 6Z"/></svg>`;

const PORTRAIT = '(max-aspect-ratio: 1/1)';
const balloonSize = (variant, width) => {
  const [, , w, h] = wordmark[variant].viewBox;
  return html`width="${width}" height="${Math.round((width * h) / w)}"`;
};

/** Palavra LUCAS em preto chapado, com a tinta da composição parada por cima. */
const wordSvg = (variant) => html`<svg class="word word-${variant}" viewBox="${wordmark[variant].viewBox.join(' ')}" aria-hidden="true" focusable="false">${wordmark[variant].letters.map((l) => html`<path d="${l.d}"/>`)}<g class="word-still"><use href="#ink-${variant}"/></g></svg>`;

/**
 * Tinta compartilhada: o traço (usado pelo SVG) e o recorte do balão (usado pelo CSS em .still-balloon).
 * O balão é um <picture> sobre a palavra, e não um <image> dentro de cada SVG, porque assim o navegador
 * baixa só a variante visível e a descobre antes do CSS.
 */
const inkDefs = () => html`<svg class="ink-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${['wide', 'tall'].map((v) => {
  const [, , w, h] = wordmark[v].viewBox;
  return html`<path id="ink-${v}" d="${ink[v]}"/><clipPath id="clip-${v}" clipPathUnits="objectBoundingBox"><use href="#ink-${v}" transform="scale(${1 / w} ${1 / h})"/></clipPath>`;
})}</defs></svg>`;

const iconMaterial = html`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor"/></svg>`;
const iconPause = html`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path class="icon-pause" d="M6 4h2.75v12H6zM11.25 4H14v12h-2.75z" fill="currentColor"/><path class="icon-play" d="M6.5 3.8v12.4L16 10z" fill="currentColor"/></svg>`;

const langLink = (locale, alt) => {
  const other = locale === 'pt' ? 'en' : 'pt';
  return html`<a class="lang" href="${alt[other]}" hreflang="${ui[other].lang}" lang="${ui[other].lang}" aria-label="${ui[locale].otherLang.label}">${ui[locale].otherLang.short}</a>`;
};
const navList = (locale, base, extra = []) => html`<ul>${[...ui[locale].nav, ...extra].map(([hash, label]) => html`<li><a href="${base}${hash}">${label}</a></li>`)}</ul>`;

function layout({ locale, path, alt, title, description, body, jsonLd, type = 'website', pageClass, isHome = false }) {
  const t = ui[locale];
  const canonical = SITE_URL + path;
  const homePath = routes.home[locale];
  const base = isHome ? '' : homePath;
  const header = isHome ? '' : html`<header class="masthead">
  <a class="brand" href="${homePath}" aria-label="${t.homeLabel}">Lucas Souza</a>
  <nav class="nav" aria-label="${t.navLabel}">${navList(locale, base)}</nav>
  <a class="masthead-contact" href="${base}#contato">${t.contact}</a>
  ${langLink(locale, alt)}
</header>
`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="${ui.pt.lang}" href="${SITE_URL + alt.pt}">
<link rel="alternate" hreflang="en" href="${SITE_URL + alt.en}">
<link rel="alternate" hreflang="x-default" href="${SITE_URL + alt.pt}">
<meta name="theme-color" content="#ffffff">
<meta name="color-scheme" content="light">
<meta name="author" content="${esc(person.fullName)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Lucas Souza">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/assets/img/og-${locale}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
<script type="module" src="/assets/js/site.js"></script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body id="topo" class="${pageClass}">
<a class="skip" href="#conteudo">${esc(t.skip)}</a>
${header}<main id="conteudo">
${body}
</main>
<footer class="colophon">
  ${isHome ? '' : inkEdge}
  <div class="colophon-grid">
    <nav aria-label="${t.footerLabel}">
      <h2>${isHome ? t.footerPages : t.footerSite}</h2>
      ${navList(locale, base, isHome ? [] : [['#contato', t.contact]])}
    </nav>
    <div>
      <h2>${t.footerCases}</h2>
      <ul>${projects.filter((p) => p.caseStudy).map((p) => html`<li><a href="${routes.case(p.slug)[locale]}"${raw(routes.case(p.slug)[locale] === path ? ' aria-current="page"' : '')}>${p[locale].name}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h2>${t.footerChannels}</h2>
      <ul>
        ${isHome ? '' : html`<li><a href="mailto:${person.email}">${t.email}</a></li>`}
        <li>${external(person.links.linkedin, 'LinkedIn')}</li>
        <li>${external(person.links.github, 'GitHub')}</li>
        <li>${external(person.links.whatsapp, 'WhatsApp', person.whatsappLabel)}</li>
      </ul>
    </div>
    <div>
      <h2>${t.footerPlace}</h2>
      <p class="clock" hidden>${t.localTime} <time data-clock></time></p>
      <p><a href="${alt[locale === 'pt' ? 'en' : 'pt']}" hreflang="${ui[locale === 'pt' ? 'en' : 'pt'].lang}" lang="${ui[locale === 'pt' ? 'en' : 'pt'].lang}">${t.otherLang.label}</a></p>
    </div>
  </div>
  <div class="colophon-end">
    <p>© <span data-year>2026</span> ${esc(person.fullName)}</p>
    <p>${esc(t.footer)} ${external('https://github.com/lucassadvjr/lucassadvjr.github.io', t.sourceLink)}</p>
    <p><a href="#topo">${t.backTop}</a></p>
  </div>
</footer>
</body>
</html>
`;
}

/** Título de seção: a primeira oração em preto e a continuação em cinza, no mesmo corpo. */
const sectionHead = (id, title, intro) => html`<div class="section-head"><h2 id="${id}">${title}${/[.?!]$/.test(title) ? '' : '.'}</h2> <p>${intro}</p></div>`;

function printout(p) {
  const openWords = new Set(['pendente', 'open']);
  return html`
<figure class="printout" aria-label="${p.label}">
  <div class="paper">
    <p class="pr-head"><b>${p.head[0]}</b> <span>${p.head[1]}</span></p>
    <table class="pr-table">
      <thead><tr>${p.cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>
        ${p.rows.map((r) => html`<tr class="${openWords.has(r[4]) ? 'is-open' : 'is-ok'}"><td>${r[0]}</td><td class="pr-calc">${r[1]} <span>${r[2]}</span></td><td class="pr-num">${r[3]}</td><td class="pr-verdict">${r[4]}</td></tr>`)}
      </tbody>
    </table>
    <p class="pr-foot"><b>${p.open}</b> <span>${p.foot}</span></p>
  </div>
</figure>`;
}

/** Fluxo de arquitetura. Etapas curtas (até 5) viram camadas lado a lado; as longas, uma linha vertical. */
function flow(c) {
  return html`<ol class="flow ${c.flow.length > 5 ? 'flow-line' : 'flow-layers'}" aria-label="${c.flowTitle}">${c.flow.map(([k, v]) => html`<li${/\((minha parte|my part)\)/.test(k) ? raw(' class="is-mine"') : ''}><b>${k}</b> <span>${v}</span></li>`)}</ol>`;
}

const shot = ([name, w, h], alt) => html`<figure class="shot"><img src="/assets/img/work/${name}-800.webp" srcset="/assets/img/work/${name}-800.webp 800w, /assets/img/work/${name}-1600.webp 1600w" sizes="(min-width: 1000px) 64vw, 94vw" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async"></figure>`;

/** Resultado de uma consulta: cada valor com a fonte, e a ausência dita com todas as letras. */
const lookup = (l) => html`<figure class="lookup">
  <figcaption class="pr-head"><b>${l.title}</b> <span>${l.operation}</span></figcaption>
  <dl>${l.rows.map(([name, value, source]) => html`<div${raw(value ? '' : ' class="is-missing"')}><dt>${name}</dt><dd class="lookup-value">${value ?? l.missing}</dd><dd class="lookup-source">${source}</dd></div>`)}</dl>
  <p class="pr-foot">${l.foot}</p>
</figure>`;

function projectBlock(p, locale) {
  const c = p[locale];
  const t = ui[locale];
  const href = p.caseStudy ? routes.case(p.slug)[locale] : null;
  let evidence;
  if (p.slug === 'revisor-nfe') evidence = printout(home[locale].printout);
  else if (p.caseStudy) evidence = flow(c);
  else if (c.lookup) evidence = lookup(c.lookup);
  else evidence = shot(p.images[0], c.alts[0]);
  return html`
<article class="project" aria-labelledby="p-${p.slug}">
  <div class="project-copy">
    <h3 id="p-${p.slug}">${href ? html`<a href="${href}">${c.name}</a>` : c.name}</h3>
    <p class="project-kind">${c.kind}</p>
    <p class="project-summary">${c.summary}</p>
    ${c.fields ? html`<dl class="fields">${c.fields.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : ''}
    <p class="project-stack"><span class="sr-only">${t.techLabel}: </span>${(c.stack ?? p.stack).join(', ')}</p>
    ${href || p.url || p.repo ? html`<p class="links">
      ${href ? html`<a class="pill" href="${href}">${t.caseCta}<span class="sr-only">: ${c.name}</span></a>` : ''}
      ${p.url ? external(p.url, t.live, c.name) : ''}
      ${p.repo ? external(p.repo, t.repo, c.name) : ''}
    </p>` : ''}
  </div>
  <div class="project-evidence">${evidence}</div>
</article>`;
}

function hero(locale) {
  const h = home[locale].hero;
  const t = ui[locale];
  const lead = projects.find((p) => p.caseStudy);
  return html`
<section class="hero" data-liquid data-material="foil" aria-labelledby="hero-title">
  ${inkDefs()}
  <div class="hero-stage" aria-hidden="true">
    ${wordSvg('wide')}
    ${wordSvg('tall')}
    <picture class="word-still still-balloon">
      <source media="${PORTRAIT}" srcset="/assets/img/balloon/tall-foil-s.webp" ${balloonSize('tall', 800)}>
      <img src="/assets/img/balloon/wide-foil-s.webp" ${balloonSize('wide', 1400)} alt="LUCAS" fetchpriority="high">
    </picture>
  </div>
  <canvas class="liquid" aria-hidden="true"></canvas>
  <div class="hero-ui">
    <div class="hero-top">
      <a class="pill" href="#contato">${t.contact}</a>
      <nav class="nav" aria-label="${t.navLabel}">${navList(locale, '')}</nav>
      ${langLink(locale, routes.home)}
    </div>
    <div class="hero-bottom">
      <h1 id="hero-title">${h.title}</h1>
      <div class="hero-about">
        <p>${h.role}</p>
        <p>${h.status}</p>
      </div>
      <div class="hero-aside">
        <p><a href="${routes.case(lead.slug)[locale]}">${h.primary}</a></p>
        <p class="hero-channels">${external(person.links.github, 'GitHub')} ${external(person.links.linkedin, 'LinkedIn')}</p>
        <div class="hero-controls" hidden>
          <button type="button" data-liquid-material aria-label="${h.material}" title="${h.material}">${iconMaterial}</button>
          <button type="button" data-liquid-pause aria-pressed="false" aria-label="${h.pause}" title="${h.pause}">${iconPause}</button>
        </div>
      </div>
    </div>
  </div>
</section>`;
}

export function renderHome(locale) {
  const h = home[locale];
  const t = ui[locale];
  const body = html`${hero(locale)}

<section class="statement" aria-label="${h.statementLabel}">
  <p>${h.statement}</p>
</section>

<section class="section" id="casos" aria-labelledby="casos-title">
  ${sectionHead('casos-title', h.work.title, h.work.intro)}
  <div class="projects">${projects.map((p) => projectBlock(p, locale))}</div>
</section>

<section class="section" id="metodo" aria-labelledby="metodo-title">
  ${sectionHead('metodo-title', h.method.title, h.method.intro)}
  <ul class="principles">${h.method.items.map(([k, v]) => html`<li><h3>${k}</h3><p>${v}</p></li>`)}</ul>
</section>

<section class="section" id="competencias" aria-labelledby="competencias-title">
  ${sectionHead('competencias-title', h.skills.title, h.skills.intro)}
  <table class="skills" role="table">
    <thead role="rowgroup"><tr role="row">${h.skills.cols.map((c) => html`<th role="columnheader" scope="col">${c}</th>`)}</tr></thead>
    <tbody role="rowgroup">${h.skills.areas.map(([a, b, c]) => html`<tr role="row"><th role="rowheader" scope="row">${a}</th><td role="cell" data-label="${h.skills.cols[1]}">${b}</td><td role="cell" data-label="${h.skills.cols[2]}">${c}</td></tr>`)}</tbody>
  </table>
</section>

<section class="section" id="trajetoria" aria-labelledby="trajetoria-title">
  ${sectionHead('trajetoria-title', h.path.title, h.path.intro)}
  <div class="path">
    <img class="portrait" src="/assets/img/work/lucas-souza-360.webp" srcset="/assets/img/work/lucas-souza-360.webp 360w, /assets/img/work/lucas-souza-720.webp 720w" sizes="(min-width: 1000px) 32vw, (min-width: 640px) 40vw, 94vw" width="720" height="900" alt="${h.path.photoAlt}" loading="lazy" decoding="async">
    <ol class="timeline">${h.path.items.map(([when, role, org, text]) => html`<li><p class="when">${when}</p><div><h3>${role}</h3><p class="org">${org}</p><p>${text}</p></div></li>`)}</ol>
  </div>
</section>

<section class="section" id="bancada" aria-labelledby="bancada-title">
  ${sectionHead('bancada-title', h.lab.title, h.lab.intro)}
  <ul class="lab">${lab.map((item) => html`<li>
    <h3>${item.name}</h3>
    <p>${item[locale]}</p>
    <p class="project-stack">${item.stack}</p>
    <p class="links">${item.url ? external(item.url, t.live, item.name) : ''} ${item.repo ? external(item.repo, t.repo, item.name) : ''}</p>
  </li>`)}</ul>
</section>

<section class="contact" id="contato" aria-labelledby="contato-title">
  ${inkEdge}
  <div class="contact-head">
    <h2 id="contato-title">${h.contact.title}</h2>
    <div>
      <p>${h.contact.body}</p>
      <p class="contact-copy"><button class="pill" type="button" data-copy="${person.email}" data-done="${h.contact.copied}" hidden>${h.contact.copy}</button> <span role="status"></span></p>
    </div>
  </div>
  <p class="contact-email"><a href="mailto:${person.email}">${person.email}</a></p>
</section>`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    inLanguage: ui[locale].lang,
    mainEntity: {
      '@type': 'Person',
      name: person.fullName,
      alternateName: person.name,
      url: SITE_URL + routes.home[locale],
      image: `${SITE_URL}/assets/img/work/lucas-souza-720.webp`,
      email: `mailto:${person.email}`,
      jobTitle: locale === 'pt' ? 'Desenvolvedor back-end' : 'Back-end developer',
      address: { '@type': 'PostalAddress', addressLocality: 'Uberlândia', addressRegion: 'MG', addressCountry: 'BR' },
      knowsAbout: locale === 'pt' ? ['Java', 'Spring Boot', 'Python', 'FastAPI', 'NF-e', 'APIs REST', 'Dados da NASA', 'Automação de processos fiscais'] : ['Java', 'Spring Boot', 'Python', 'FastAPI', 'NF-e', 'REST APIs', 'NASA Earth data', 'Tax process automation'],
      sameAs: [person.links.github, person.links.linkedin],
    },
  };
  return layout({ locale, path: routes.home[locale], alt: routes.home, title: h.title, description: h.description, body, jsonLd, pageClass: 'page-home', isHome: true });
}

export function renderCase(project, locale) {
  const c = project[locale];
  const t = ui[locale];
  const cases = projects.filter((p) => p.caseStudy);
  const next = cases[(cases.indexOf(project) + 1) % cases.length];
  const alt = routes.case(project.slug);
  const [name, line] = c.title.split(': ');
  const list = (id, title, items, cls) => html`<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2><ul class="${cls}">${items.map((v) => html`<li>${v}</li>`)}</ul></section>`;
  const body = html`
<article class="case" aria-labelledby="case-title">
  <header class="case-head">
    <h1 id="case-title"><span class="case-name">${name}<span class="sr-only">:</span></span> <span class="case-line">${line}</span></h1>
  </header>
  <aside class="case-facts" aria-label="${t.factsLabel}">
    <dl class="fields">
      ${c.facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}
      <div><dt>${t.techLabel}</dt><dd>${project.stack.join(', ')}</dd></div>
    </dl>
    <p class="links">${project.url ? external(project.url, t.live, name) : ''} ${external(project.repo, t.repo, name)}</p>
  </aside>
  <div class="case-body">
    <p class="case-intro">${c.intro}</p>
    ${c.sections.map((s, i) => html`<section><h2>${s.heading}</h2>${s.body.map((p) => html`<p>${p}</p>`)}${i === 1 && project.slug === 'revisor-nfe' ? printout(home[locale].printout) : ''}</section>`)}
    <section aria-labelledby="flow-title"><h2 id="flow-title">${c.flowTitle}</h2><p>${c.flowIntro}</p>${flow(c)}</section>
    <section aria-labelledby="dec-title"><h2 id="dec-title">${c.decisionsTitle}</h2>${c.decisions.map(([k, v, why]) => html`<div class="decision"><h3>${k}</h3><p>${v}</p><p class="why">${why}</p></div>`)}</section>
    ${list('ver-title', c.verifyTitle, c.verify, 'checks')}
    ${list('lim-title', c.limitsTitle, c.limits, 'checks checks-open')}
    <section aria-labelledby="learn-title"><h2 id="learn-title">${c.learnedTitle}</h2><p>${c.learned}</p></section>
  </div>
</article>
<nav class="case-next" aria-label="${t.nextCase}">
  <a href="${routes.case(next.slug)[locale]}"><span>${t.nextCase}</span> <b>${next[locale].name}</b></a>
</nav>`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: c.name,
    headline: c.title,
    description: c.description,
    inLanguage: ui[locale].lang,
    codeRepository: project.repo,
    programmingLanguage: project.languages,
    author: { '@type': 'Person', name: person.fullName, url: SITE_URL + routes.home[locale] },
  };
  return layout({ locale, path: alt[locale], alt, title: `${c.title} | Lucas Souza`, description: c.description, body, jsonLd, type: 'article', pageClass: 'page-case' });
}

export function renderNotFound() {
  const body = html`
<section class="notfound" aria-labelledby="nf-title">
  <p class="notfound-code" aria-hidden="true">404</p>
  <h1 id="nf-title">${ui.pt.notFoundTitle}</h1>
  <div class="notfound-body">
    <p>${ui.pt.notFoundBody} <a href="/">${ui.pt.backHome}</a>.</p>
    <p lang="en">${ui.en.notFoundBody} <a href="/en/">${ui.en.backHome}</a>.</p>
  </div>
</section>`;
  return layout({ locale: 'pt', path: '/404.html', alt: routes.home, title: `${ui.pt.notFoundTitle} | Lucas Souza`, description: ui.pt.notFoundBody, body, pageClass: 'page-404' })
    .replace(`<link rel="canonical" href="${SITE_URL}/404.html">`, '<meta name="robots" content="noindex">');
}

export function allPages() {
  const pages = [];
  for (const locale of ['pt', 'en']) {
    pages.push({ path: routes.home[locale], html: renderHome(locale) });
    for (const p of projects.filter((x) => x.caseStudy)) pages.push({ path: routes.case(p.slug)[locale], html: renderCase(p, locale) });
  }
  pages.push({ path: '/404.html', html: renderNotFound(), noindex: true });
  return pages;
}
