// Camada interativa do site. Tudo é melhoria progressiva: sem este arquivo,
// sem WebGL ou com movimento reduzido, o conteúdo continua completo.
(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Data e relógio ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- Revelações ao entrar na tela ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.25 });
    document.querySelectorAll('.printout, .flow li, .contact-title').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.printout, .flow li, .contact-title').forEach((el) => el.classList.add('in'));
  }

  /* ---------- Rolagem: manifesto, galeria, faixa ---------- */
  const manifesto = document.querySelector('.manifesto');
  const manifestoWords = manifesto ? [...manifesto.querySelectorAll('.w')] : [];
  const gallery = document.querySelector('.gallery');
  const track = gallery && gallery.querySelector('.gallery-track');
  const marquee = document.querySelector('.marquee-track');
  const marqueeAnim = marquee && marquee.getAnimations ? marquee.getAnimations()[0] : null;
  const wide = window.matchMedia('(min-width: 75rem)');
  let pinned = false;
  let travel = 0;

  const layoutGallery = () => {
    pinned = !!track && wide.matches && !reduce;
    root.classList.toggle('pin', pinned);
    if (pinned) {
      // Só fixa se todos os painéis couberem inteiros na altura da tela.
      const tooTall = [...track.querySelectorAll('.panel')].some((panel) => panel.scrollHeight > panel.clientHeight + 2);
      if (tooTall) { pinned = false; root.classList.remove('pin'); }
    }
    if (!pinned) { if (track) track.style.transform = ''; return; }
    travel = Math.max(0, track.scrollWidth - window.innerWidth);
    gallery.style.setProperty('--gallery-h', `${travel + window.innerHeight}px`);
  };

  let lastY = window.scrollY;
  let velocity = 0;
  const onScroll = () => {
    const y = window.scrollY;
    velocity = lerp(velocity, y - lastY, 0.2);
    lastY = y;
    if (manifestoWords.length) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((window.innerHeight * 0.85 - r.top) / (r.height * 0.9));
      const lit = Math.round(p * manifestoWords.length);
      manifestoWords.forEach((w, i) => w.classList.toggle('on', i < lit));
    }
    if (pinned) {
      const r = gallery.getBoundingClientRect();
      const p = clamp(-r.top / (gallery.offsetHeight - window.innerHeight || 1));
      track.style.transform = `translate3d(${(-p * travel).toFixed(1)}px, 0, 0)`;
      gallery.style.setProperty('--progress', p.toFixed(4));
    }
  };
  if (!reduce) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { onScroll(); ticking = false; });
    }, { passive: true });
    if (marqueeAnim) {
      const spin = () => {
        velocity *= 0.92;
        marqueeAnim.playbackRate = lerp(marqueeAnim.playbackRate, 1 + clamp(Math.abs(velocity) / 6, 0, 5) * Math.sign(velocity || 1), 0.1);
        requestAnimationFrame(spin);
      };
      requestAnimationFrame(spin);
    }
  }
  layoutGallery();
  onScroll();
  window.addEventListener('resize', () => { layoutGallery(); onScroll(); });
  window.addEventListener('load', () => { layoutGallery(); onScroll(); });

  // Teclado na galeria fixada: leva a rolagem até o painel que recebeu foco.
  if (track) {
    track.addEventListener('focusin', (e) => {
      if (!pinned) return;
      const panel = e.target.closest('.panel');
      if (!panel) return;
      const p = clamp(panel.offsetLeft / (track.scrollWidth - window.innerWidth || 1));
      const top = gallery.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + p * (gallery.offsetHeight - window.innerHeight), behavior: 'instant' });
    });
  }

  /* ---------- Cursor e e-mail magnético ---------- */
  if (finePointer && !reduce) {
    const cursor = document.querySelector('.cursor');
    const label = cursor && cursor.querySelector('.cursor-label');
    let x = -100; let y = -100; let cx = -100; let cy = -100;
    window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cursor.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
    const follow = () => {
      cx = lerp(cx, x, 0.22); cy = lerp(cy, y, 0.22);
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(follow);
    };
    if (cursor) requestAnimationFrame(follow);
    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('pointerenter', () => { label.textContent = el.dataset.cursor; cursor.classList.add('is-big'); });
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-big'));
    });
    document.querySelectorAll('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.12}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Copiar e-mail ---------- */
  document.querySelectorAll('[data-copy]').forEach((button) => {
    if (!navigator.clipboard) return;
    const status = button.parentElement.querySelector('.copy-status');
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        if (status) status.textContent = button.dataset.done;
      } catch {
        if (status) status.textContent = button.dataset.copy;
      }
    });
  });
})();
