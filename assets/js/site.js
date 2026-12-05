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

  /* ---------- Carregador e entrada ---------- */
  const ready = () => requestAnimationFrame(() => body.classList.add('is-ready'));
  const loader = document.querySelector('.loader');
  if (root.classList.contains('first-visit') && loader && !reduce) {
    const count = loader.querySelector('.loader-count');
    const start = performance.now();
    const duration = 650;
    const step = (now) => {
      const t = clamp((now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      loader.style.setProperty('--p', eased.toFixed(3));
      if (t < 1) requestAnimationFrame(step);
      else { root.classList.add("loaded"); setTimeout(ready, 150); }
    };
    requestAnimationFrame(step);
  } else {
    ready();
  }

  /* ---------- Campo de dígitos em WebGL ---------- */
  function startField(canvas) {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) { root.classList.add('no-webgl'); return; }
    const hero = canvas.parentElement;
    const counter = hero.querySelector('.counter');
    const countEl = hero.querySelector('[data-count]');
    const GLYPHS = '0123456789.,%+−×÷=$✓';
    const CHECK = GLYPHS.length - 1;
    const TRAIL = 8;

    const vert = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
    const frag = `
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform float uCell; uniform float uScroll;
uniform vec3 uTrail[${TRAIL}]; uniform sampler2D uAtlas; uniform float uCount; uniform float uCheck;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 fragPx = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float col = floor(fragPx.x / uCell);
  float speed = 0.35 + hash(vec2(col, 7.0)) * 1.1;
  vec2 p = vec2(fragPx.x, fragPx.y - uTime * speed * uCell * 0.6 - uScroll * uRes.y * 0.35);
  vec2 cell = floor(p / uCell);
  vec2 local = fract(p / uCell);
  float n = noise(cell * 0.085 + vec2(uTime * 0.03, 0.0));
  float base = smoothstep(0.42, 0.95, n) * 0.34 + 0.035;
  float g = floor(hash(cell + floor(uTime * 0.35 + hash(cell) * 9.0)) * (uCount - 1.0));
  float infl = 0.0;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec3 m = uTrail[i];
    float d = distance(fragPx, m.xy);
    infl = max(infl, m.z * (1.0 - smoothstep(uCell * 1.2, uCell * 5.5, d)));
  }
  float sweepY = mod(uTime * 0.09, 1.6) * uRes.y;
  float sweep = (1.0 - smoothstep(0.0, uCell * 2.5, abs(fragPx.y - sweepY))) * step(0.6, n);
  float chk = max(infl, sweep * 0.8);
  float isCheck = step(0.3, chk);
  float glyph = mix(g, uCheck, isCheck);
  vec2 uv = vec2((glyph + local.x) / uCount, local.y);
  float a = texture2D(uAtlas, uv).r;
  vec3 paper = vec3(0.93, 0.925, 0.9);
  vec3 signal = vec3(0.43, 0.52, 1.0);
  vec3 c = mix(paper, signal, isCheck);
  float alpha = a * clamp(base + chk * 0.95, 0.0, 1.0) * (1.0 - uScroll);
  gl_FragColor = vec4(c * alpha, alpha);
}`;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (err) {
      root.classList.add('no-webgl');
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (name) => gl.getUniformLocation(prog, name);
    const U = { res: u('uRes'), time: u('uTime'), cell: u('uCell'), scroll: u('uScroll'), trail: u('uTrail'), atlas: u('uAtlas'), count: u('uCount'), check: u('uCheck') };

    // Atlas de glifos desenhado em canvas 2D com a fonte do site.
    const atlas = document.createElement('canvas');
    const G = 64;
    atlas.width = G * GLYPHS.length;
    atlas.height = G;
    const drawAtlas = () => {
      const ctx = atlas.getContext('2d');
      ctx.clearRect(0, 0, atlas.width, atlas.height);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '400 40px "Anonymous Pro", ui-monospace, monospace';
      [...GLYPHS].forEach((ch, i) => ctx.fillText(ch, i * G + G / 2, G / 2 + 2));
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, atlas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U.atlas, 0);
    };

    let dpr = 1;
    let cellCss = 20;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cellCss = window.innerWidth < 640 ? 16 : 20;
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.cell, cellCss * dpr);
    };

    const trail = new Float32Array(TRAIL * 3);
    let head = 0;
    let lastX = -999;
    let lastY = -999;
    const checked = new Set();
    let shown = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (Math.hypot(x - lastX, y - lastY) < cellCss * 0.8) return;
      lastX = x; lastY = y;
      head = (head + 1) % TRAIL;
      trail.set([x * dpr, y * dpr, 1], head * 3);
      const cx = Math.floor(x / cellCss);
      const cy = Math.floor(y / cellCss);
      for (let dx = -2; dx <= 2; dx += 1) for (let dy = -2; dy <= 2; dy += 1) checked.add(`${cx + dx}:${cy + dy}`);
      if (counter && !counter.classList.contains('is-live')) counter.classList.add('is-live');
      if (reduce) draw(performance.now());
    }, { passive: true });

    let scroll = 0;
    const start = performance.now();
    const draw = (now) => {
      const t = reduce ? 12 : (now - start) / 1000;
      for (let i = 0; i < TRAIL; i += 1) trail[i * 3 + 2] *= reduce ? 1 : 0.955;
      gl.uniform1f(U.time, t);
      gl.uniform1f(U.scroll, scroll);
      gl.uniform3fv(U.trail, trail);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (countEl && checked.size !== shown) {
        shown = Math.round(lerp(shown, checked.size, 0.25));
        if (Math.abs(shown - checked.size) < 2) shown = checked.size;
        countEl.textContent = String(shown).padStart(4, '0');
      }
    };

    let running = false;
    let raf = 0;
    const loop = (now) => { draw(now); if (running) raf = requestAnimationFrame(loop); };
    const setRunning = (on) => {
      if (reduce) return;
      if (on && !running) { running = true; raf = requestAnimationFrame(loop); }
      if (!on) { running = false; cancelAnimationFrame(raf); }
    };
    let visible = true;
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; setRunning(visible && !document.hidden); }).observe(hero);
    document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));
    window.addEventListener('scroll', () => { scroll = clamp(window.scrollY / (hero.offsetHeight || 1)); }, { passive: true });
    window.addEventListener('resize', () => { resize(); if (reduce) draw(0); });

    gl.uniform1f(U.count, GLYPHS.length);
    gl.uniform1f(U.check, CHECK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const go = () => { drawAtlas(); resize(); if (reduce) draw(0); else setRunning(true); };
    (document.fonts && document.fonts.load ? document.fonts.load('400 40px "Anonymous Pro"').catch(() => {}) : Promise.resolve()).then(go);
  }
  const field = document.querySelector('.field');
  if (field) startField(field);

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
