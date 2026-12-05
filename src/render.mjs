// Templates do site. Funções puras: recebem dados e devolvem HTML como string.
import { SITE_URL, person, ui, home } from './content/site.mjs';
import { projects, lab } from './content/projects.mjs';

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

const external = (href, label, extra = '') => html`<a href="${href}" rel="noopener" ${raw(extra)}>${label}<span class="ext" aria-hidden="true">↗</span></a>`;

export const markSvg = (size = 28) => html`<svg class="mark-svg" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="29" height="29" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M9 7.5V22.5H15.5L24.5 9.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;

function layout({ locale, path, alt, title, description, body, jsonLd, type = 'website' }) {
  const t = ui[locale];
  const other = locale === 'pt' ? 'en' : 'pt';
  const canonical = SITE_URL + path;
  const navBase = path === routes.home[locale] ? '' : routes.home[locale];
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
<meta name="theme-color" content="#f6f8f2">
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
<link rel="preload" href="/assets/fonts/bitter-var.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="/assets/fonts/fira-sans-400.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="/assets/js/site.js" defer></script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#conteudo">${esc(t.skip)}</a>
<header class="masthead">
  <a class="brand" href="${routes.home[locale]}" aria-label="${esc(t.homeLabel)}">${markSvg()}<span>Lucas Souza</span></a>
  <nav class="nav" aria-label="${locale === 'pt' ? 'Principal' : 'Main'}">
    <ul>
      ${t.nav.map(([hash, label]) => `<li><a href="${navBase}${hash}">${esc(label)}</a></li>`).join('')}
    </ul>
  </nav>
  <a class="lang" href="${alt[other]}" hreflang="${ui[other].lang}" lang="${ui[other].lang}" aria-label="${esc(ui[locale].otherLang.label)}">${ui[locale].otherLang.short}</a>
</header>
<main id="conteudo">
${body}
</main>
<footer class="colophon">
  <div class="colophon-inner">
    <a class="brand" href="${routes.home[locale]}">${markSvg(22)}<span>Lucas Souza</span></a>
    <p>${esc(t.footer)} ${external('https://github.com/lucassadvjr/lucassadvjr.github.io', t.sourceLink)}</p>
    <p>© <span data-year>2026</span> ${esc(person.fullName)}</p>
  </div>
</footer>
</body>
</html>
`;
}

function printout(p, animate = true) {
  const openWords = new Set(['pendente', 'open']);
  return html`
<figure class="printout${animate ? '' : ' case-figure'}" aria-label="${p.label}" ${raw(animate ? 'data-animate' : '')}>
  <div class="paper">
    <p class="pr-head" aria-hidden="true">${p.head}</p>
    <table class="pr-table">
      <thead><tr>${p.cols.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>
        ${p.rows.map((r, i) => html`<tr style="--i:${i}" class="${openWords.has(r[4]) ? 'is-open' : 'is-ok'}"><td>${r[0]}</td><td class="pr-calc">${r[1]}<span>${r[2]}</span></td><td class="pr-num">${r[3]}</td><td class="pr-verdict">${r[4]}</td></tr>`)}
      </tbody>
    </table>
    <p class="pr-foot">${p.foot}</p>
  </div>
  <p class="stamp" aria-hidden="true"><span>${p.stamp[0]}</span><span>${p.stamp[1]}</span></p>
  <button class="replay" type="button" hidden>${p.replay}</button>
</figure>`;
}

function picture(name, w, h, alt, sizes, eager = false) {
  return html`<img src="/assets/img/work/${name}-800.webp" srcset="/assets/img/work/${name}-800.webp 800w, /assets/img/work/${name}-1600.webp 1600w" sizes="${sizes}" width="${w}" height="${h}" alt="${alt}" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"')}>`;
}

function projectRecord(p, locale, index) {
  const c = p[locale];
  const t = ui[locale];
  if (p.caseStudy) {
    const href = routes.case(p.slug)[locale];
    return html`
<article class="record${index === 0 ? ' record-lead' : ''}" aria-labelledby="p-${p.slug}">
  <header class="record-head">
    <p class="record-kind">${c.kind}</p>
    <h3 id="p-${p.slug}"><a href="${href}">${c.name}</a></h3>
    <p class="record-summary">${c.summary}</p>
  </header>
  <dl class="fields">
    ${c.fields.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}
  </dl>
  <div class="record-foot">
    <ul class="stack" aria-label="${t.techLabel}">${p.stack.map((s) => html`<li>${s}</li>`)}</ul>
    <p class="record-links"><a class="cta" href="${href}">${t.caseCta}<span class="sr-only">: ${c.name}</span></a>${p.repo ? external(p.repo, t.repo, `aria-label="${esc(t.repo)}: ${esc(c.name)}"`) : ''}</p>
  </div>
</article>`;
  }
  return html`
<article class="record record-small" aria-labelledby="p-${p.slug}">
  <figure class="shot">${picture(p.images[0][0], p.images[0][1], p.images[0][2], c.alts[0], '(min-width: 900px) 40vw, 92vw')}</figure>
  <div>
    <p class="record-kind">${c.kind}</p>
    <h4 id="p-${p.slug}">${c.name}</h4>
    <p class="record-summary">${c.summary}</p>
    <ul class="stack" aria-label="${t.techLabel}">${p.stack.map((s) => html`<li>${s}</li>`)}</ul>
    ${p.repo ? html`<p class="record-links">${external(p.repo, t.repo, `aria-label="${esc(t.repo)}: ${esc(c.name)}"`)}</p>` : ''}
  </div>
</article>`;
}

export function renderHome(locale) {
  const h = home[locale];
  const t = ui[locale];
  const lead = projects.find((p) => p.caseStudy);
  const body = html`
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-copy">
    <h1 id="hero-title">${h.hero.title}</h1>
    <p class="hero-lead">${h.hero.lead}</p>
    <p class="hero-status"><span class="dot" aria-hidden="true"></span>${h.hero.status}</p>
    <p class="hero-actions">
      <a class="cta cta-solid" href="${routes.case(lead.slug)[locale]}">${h.hero.primary}</a>
      <a class="cta" href="mailto:${person.email}">${h.hero.secondary}</a>
    </p>
  </div>
  ${printout(h.printout)}
</section>

<section class="section" id="casos" aria-labelledby="casos-title">
  <div class="section-head"><h2 id="casos-title">${h.work.title}</h2><p>${h.work.intro}</p></div>
  ${projects.filter((p) => p.caseStudy).map((p, i) => projectRecord(p, locale, i))}
  <h3 class="subhead">${h.work.more}</h3>
  <div class="small-records">${projects.filter((p) => !p.caseStudy).map((p) => projectRecord(p, locale, 1))}</div>
</section>

<section class="section" id="metodo" aria-labelledby="metodo-title">
  <div class="section-head"><h2 id="metodo-title">${h.method.title}</h2><p>${h.method.intro}</p></div>
  <ul class="principles">
    ${h.method.items.map(([k, v]) => html`<li><h3 class="principle">${k}</h3><p>${v}</p></li>`)}
  </ul>
</section>

<section class="section" id="competencias" aria-labelledby="competencias-title">
  <div class="section-head"><h2 id="competencias-title">${h.skills.title}</h2><p>${h.skills.intro}</p></div>
  <div class="table-wrap">
    <table class="ledger">
      <thead><tr><th scope="col">${locale === 'pt' ? 'Problema' : 'Problem'}</th><th scope="col">${locale === 'pt' ? 'Com o quê' : 'With what'}</th><th scope="col">${h.skills.evidenceLabel}</th></tr></thead>
      <tbody>${h.skills.areas.map(([a, b, c]) => html`<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`)}</tbody>
    </table>
  </div>
</section>

<section class="section" id="trajetoria" aria-labelledby="trajetoria-title">
  <div class="section-head"><h2 id="trajetoria-title">${h.path.title}</h2><p>${h.path.intro}</p></div>
  <div class="path">
    <ol class="timeline">
      ${h.path.items.map(([when, role, org, text]) => html`<li><p class="when">${when}</p><h3>${role}</h3><p class="org">${org}</p><p>${text}</p></li>`)}
    </ol>
    <figure class="portrait"><figcaption>${person.fullName}</figcaption><img src="/assets/img/work/lucas-souza-360.webp" srcset="/assets/img/work/lucas-souza-360.webp 360w, /assets/img/work/lucas-souza-720.webp 720w" sizes="(min-width: 900px) 280px, 60vw" width="360" height="450" alt="${h.path.photoAlt}" loading="lazy" decoding="async"></figure>
  </div>
</section>

<section class="section" id="bancada" aria-labelledby="bancada-title">
  <div class="section-head"><h2 id="bancada-title">${h.lab.title}</h2><p>${h.lab.intro}</p></div>
  <ul class="lab">
    ${lab.map((l) => html`<li>
      <h3>${l.name}</h3>
      <p>${l[locale]}</p>
      <p class="lab-stack">${locale === 'en' && l.stackEn ? l.stackEn : l.stack}</p>
      <p class="lab-links">${l.url ? external(l.url, t.live, `aria-label="${esc(t.live)}: ${esc(l.name)}"`) : ''}${l.repo ? external(l.repo, t.repo, `aria-label="${esc(t.repo)}: ${esc(l.name)}"`) : ''}</p>
    </li>`)}
  </ul>
</section>

<section class="contact" id="contato" aria-labelledby="contato-title">
  <div class="contact-inner">
    <h2 id="contato-title">${h.contact.title}</h2>
    <p class="contact-body">${h.contact.body}</p>
    <p class="contact-email"><span class="contact-label">${h.contact.emailLabel}</span><a href="mailto:${person.email}">${person.email}</a><button class="copy" type="button" data-copy="${person.email}" data-done="${h.contact.copied}" hidden>${h.contact.copy}</button><span class="copy-status" role="status"></span></p>
    <p class="contact-label">${h.contact.others}</p>
    <ul class="channels">
      <li>${external(person.links.linkedin, 'LinkedIn')}</li>
      <li>${external(person.links.github, 'GitHub')}</li>
      <li>${external(person.links.whatsapp, `WhatsApp ${person.whatsappLabel}`)}</li>
    </ul>
  </div>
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
      knowsAbout: locale === 'pt' ? ['Java', 'Spring Boot', 'Python', 'NF-e', 'APIs REST', 'Automação de processos fiscais'] : ['Java', 'Spring Boot', 'Python', 'NF-e', 'REST APIs', 'Tax process automation'],
      sameAs: [person.links.github, person.links.linkedin],
    },
  };
  return layout({ locale, path: routes.home[locale], alt: routes.home, title: h.title, description: h.description, body: String(body), jsonLd });
}

export function renderCase(project, locale) {
  const c = project[locale];
  const t = ui[locale];
  const cases = projects.filter((p) => p.caseStudy);
  const next = cases[(cases.indexOf(project) + 1) % cases.length];
  const alt = routes.case(project.slug);
  const body = html`
<article class="case" aria-labelledby="case-title">
  <header class="case-head">
    <p class="crumb"><a href="${routes.home[locale]}#casos">${t.backHome}</a></p>
    <p class="record-kind">${c.kind}</p>
    <h1 id="case-title">${c.title}</h1>
    <p class="case-intro">${c.intro}</p>
    <dl class="fields fields-facts">
      ${c.facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}
      <div><dt>${t.techLabel}</dt><dd>${project.stack.join(', ')}</dd></div>
    </dl>
    ${project.repo ? html`<p class="record-links">${external(project.repo, `${t.repo}: github.com/lucassadvjr/${project.repo.split('/').pop()}`)}</p>` : ''}
  </header>

  ${c.sections.map((s, i) => html`<section class="case-section"><h2>${s.heading}</h2>${s.body.map((p) => html`<p>${p}</p>`)}${i === 1 && project.slug === 'revisor-nfe' ? printout(home[locale].printout, false) : ''}</section>`)}

  <section class="case-section case-wide" aria-labelledby="flow-title">
    <h2 id="flow-title">${c.flowTitle}</h2>
    <p>${c.flowIntro}</p>
    <ol class="flow">${c.flow.map(([k, v]) => html`<li><h3>${k}</h3><p>${v}</p></li>`)}</ol>
  </section>

  <section class="case-section case-wide" aria-labelledby="dec-title">
    <h2 id="dec-title">${c.decisionsTitle}</h2>
    <div class="decisions">${c.decisions.map(([k, v, why]) => html`<div class="decision"><h3>${k}</h3><p>${v}</p><p class="why">${why}</p></div>`)}</div>
  </section>

  <section class="case-section" aria-labelledby="ver-title">
    <h2 id="ver-title">${c.verifyTitle}</h2>
    <ul class="checks">${c.verify.map((v) => html`<li>${v}</li>`)}</ul>
  </section>

  <section class="case-section" aria-labelledby="lim-title">
    <h2 id="lim-title">${c.limitsTitle}</h2>
    <ul class="checks checks-open">${c.limits.map((v) => html`<li>${v}</li>`)}</ul>
  </section>

  <section class="case-section" aria-labelledby="learn-title">
    <h2 id="learn-title">${c.learnedTitle}</h2>
    <p class="learned">${c.learned}</p>
  </section>

  <nav class="case-next" aria-label="${t.nextCase}">
    <p class="contact-label">${t.nextCase}</p>
    <a href="${routes.case(next.slug)[locale]}">${next[locale].title}</a>
  </nav>
</article>`;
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
  return layout({ locale, path: alt[locale], alt, title: `${c.title} | Lucas Souza`, description: c.description, body: String(body), jsonLd, type: 'article' });
}

export function renderNotFound() {
  const body = html`
<section class="notfound" aria-labelledby="nf-title">
  <p class="stamp stamp-static" aria-hidden="true"><span>404</span><span>não confere</span></p>
  <h1 id="nf-title">${ui.pt.notFoundTitle}</h1>
  <p>${ui.pt.notFoundBody} <a href="/">${ui.pt.backHome}</a>.</p>
  <p lang="en">${ui.en.notFoundBody} <a href="/en/">${ui.en.backHome}</a>.</p>
</section>`;
  return layout({ locale: 'pt', path: '/404.html', alt: routes.home, title: `${ui.pt.notFoundTitle} | Lucas Souza`, description: ui.pt.notFoundBody, body: String(body) })
    .replace('<link rel="canonical" href="https://lucassadvjr.github.io/404.html">', '<meta name="robots" content="noindex">');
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
