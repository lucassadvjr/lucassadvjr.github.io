// Camada interativa do site. Sem JavaScript, tudo continua legível e o hero mostra a composição parada.
const $ = (selector, root = document) => root.querySelector(selector);

/* Líquido do hero: só monta com movimento permitido; os controles aparecem quando ele está de fato na tela. */
const hero = $('[data-liquid]');
if (hero) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = $('.hero-controls', hero);
  const materialButton = $('[data-liquid-material]', hero);
  const pauseButton = $('[data-liquid-pause]', hero);
  let liquid = null;
  let mounting = false;

  const setPaused = (paused) => {
    pauseButton.setAttribute('aria-pressed', String(paused));
    if (paused) liquid?.pause(); else liquid?.resume();
  };

  const sync = async () => {
    if (reduced.matches) {
      liquid?.destroy();
      liquid = null;
      return;
    }
    if (liquid || mounting) return;
    mounting = true;
    try {
      const { mountLiquid } = await import('./liquid.js');
      // A preferência pode ter mudado enquanto o módulo carregava.
      if (!reduced.matches) liquid = mountLiquid(hero);
      pauseButton.setAttribute('aria-pressed', 'false');
    } catch (error) {
      console.warn('Líquido indisponível; a composição parada continua no lugar.', error);
    } finally {
      mounting = false;
    }
  };

  new MutationObserver(() => { controls.hidden = !hero.classList.contains('liquid-on'); })
    .observe(hero, { attributes: true, attributeFilter: ['class'] });
  materialButton.addEventListener('click', () => {
    const next = hero.dataset.material === 'foil' ? 'vinyl' : 'foil';
    hero.dataset.material = next;
    liquid?.setMaterial(next);
  });
  pauseButton.addEventListener('click', () => setPaused(pauseButton.getAttribute('aria-pressed') !== 'true'));
  reduced.addEventListener('change', sync);
  sync();
}

/* Copiar e-mail */
const copy = $('[data-copy]');
if (copy && navigator.clipboard) {
  const status = $('[role="status"]', copy.parentElement);
  let timer;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      status.textContent = copy.dataset.done;
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = ''; }, 4000);
    } catch {
      location.href = `mailto:${copy.dataset.copy}`;
    }
  });
}

/* Hora em Uberlândia e ano corrente */
const clock = $('[data-clock]');
if (clock) {
  const format = new Intl.DateTimeFormat(document.documentElement.lang, { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  const tick = () => {
    clock.textContent = format.format(new Date());
    setTimeout(tick, 60000 - (Date.now() % 60000));
  };
  tick();
  clock.parentElement.hidden = false;
}
const year = $('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());
