// Líquido do hero: simulação de fluido (stable fluids) em WebGL2, sem dependências.
// A tinta é um campo escalar; o quadro final corta esse campo num limiar e mostra,
// dentro da mancha, o balão sobre preto puro. Fora dela o canvas é transparente.
// Unidade de comprimento da simulação: o lado menor da section. Eixo y para baixo.

const CFG = {
  pad: 0.12,          // folga do domínio além da tela: a mancha sai pela borda sem bater em parede
  velRes: 112,        // células de velocidade por unidade (~139 no lado menor, com a folga)
  dyeRes: 448,        // células de tinta por unidade (~556 no lado menor)
  pressureIters: 22,
  curl: 4.5,           // confinamento de vorticidade: lóbulos e franjas
  noise: 1.2,         // turbulência larga, só onde há tinta
  velDecay: 1.25,     // perda de velocidade (1/s)
  dyeDecay: 0.1,     // perda proporcional da tinta (1/s)
  dyeFade: 0.17,       // perda constante da tinta (1/s): é ela que faz a borda recuar
  dyeSpread: 17,      // difusão (1/s, em células): dissolve fios finos e arredonda a massa
  // Secagem extra sobre o texto do hero (1/s): [deitado, em pé]. Sozinho, o líquido quase
  // não cobre o texto; com o ponteiro ele passa, mas recua logo.
  dryAuto: [1.1, 5],
  dryHand: [0.45, 1.2],
  threshold: 0.32,    // corte da máscara
  radius: 0.074,      // raio base do traço, em raiz da área da section
  push: 1.15,         // quanto da velocidade do traço passa ao fluido
  maxSpeed: 4.5,
  idle: 2500,         // ms parado até o emissor autônomo assumir
  idleTouch: 700,
  maxDpr: 2,
  minScale: 0.75,
  slowFrame: 21,      // ms: acima disso, em média, a resolução cai
  wipe: 0.9,          // s: troca de material
};

const MAX_SEG = 8;
const FILES = { wide: { l: 2800, s: 1400 }, tall: { l: 1600, s: 800 } };
const MATERIALS = ['foil', 'vinyl'];

/* ---------- shaders ---------- */

const VERT = `#version 300 es
out vec2 uv;
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 o;
`;

const FRAG = {
  copy: `uniform sampler2D uSrc;
void main(){ o = texture(uSrc, uv); }`,

  // Transporte. Fora do domínio não entra nada.
  advect: `uniform sampler2D uSrc, uVel;
uniform vec2 uDomain;
uniform float uDt, uDecay, uFade, uSpread, uDry, uDryY;
void main(){
  vec2 p = uv - uDt * texture(uVel, uv).xy / uDomain;
  vec2 inside = step(vec2(0.0), p) * step(p, vec2(1.0));
  vec4 c = texture(uSrc, p);
  if (uSpread > 0.0) {
    vec2 e = 1.5 / vec2(textureSize(uSrc, 0));
    vec4 n = texture(uSrc, p + vec2(e.x, 0.0)) + texture(uSrc, p - vec2(e.x, 0.0))
           + texture(uSrc, p + vec2(0.0, e.y)) + texture(uSrc, p - vec2(0.0, e.y));
    c = mix(c, 0.25 * n, min(uSpread * uDt, 0.8));
  }
  c *= inside.x * inside.y * exp(-uDecay * uDt);
  float fade = uFade + uDry * smoothstep(uDryY - 0.05, uDryY + 0.01, uv.y);
  o = uFade > 0.0 ? max(c - fade * uDt, 0.0) : c;
}`,

  // Traços do quadro: cápsulas entre a posição anterior e a atual de cada emissor.
  splat: `uniform sampler2D uSrc;
uniform vec2 uDomain;
uniform float uPad, uDt, uTime;
uniform bool uIsDye;
uniform int uN;
uniform vec4 uSeg[${MAX_SEG}];
uniform vec4 uPar[${MAX_SEG}];
void main(){
  vec4 c = texture(uSrc, uv);
  vec2 p = uv * uDomain - uPad;
  for (int i = 0; i < ${MAX_SEG}; i++) {
    if (i >= uN) break;
    vec2 a = uSeg[i].xy, ab = uSeg[i].zw - a, ap = p - a;
    float h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    vec2 q = ap - ab * h;
    // contorno do pincel levemente irregular, para o traço não parecer um tubo
    float w = 1.0 + 0.18 * sin(p.x * 17.0 + uTime * 1.7) * sin(p.y * 15.0 - uTime * 1.3);
    float r = uPar[i].x * w;
    float d = dot(q, q) / (r * r);
    if (uIsDye) c.x = max(c.x, uPar[i].w * exp(-d * d * 0.55 - d * 0.6));
    else c.xy = mix(c.xy, uPar[i].yz, exp(-d * 0.8) * (1.0 - exp(-uDt * 26.0)));
  }
  o = c;
}`,

  curl: `uniform sampler2D uVel;
uniform vec2 uTexel;
void main(){
  float l = texture(uVel, uv - vec2(uTexel.x, 0.0)).y, r = texture(uVel, uv + vec2(uTexel.x, 0.0)).y;
  float t = texture(uVel, uv - vec2(0.0, uTexel.y)).x, b = texture(uVel, uv + vec2(0.0, uTexel.y)).x;
  o = vec4(0.5 * (r - l - b + t), 0.0, 0.0, 1.0);
}`,

  // Confinamento de vorticidade + turbulência larga (rotacional de senos), só na tinta.
  force: `uniform sampler2D uVel, uCurl, uDye;
uniform vec2 uTexel, uDomain;
uniform float uDt, uCurlK, uNoise, uTime, uMax;
void main(){
  float l = texture(uCurl, uv - vec2(uTexel.x, 0.0)).x, r = texture(uCurl, uv + vec2(uTexel.x, 0.0)).x;
  float t = texture(uCurl, uv - vec2(0.0, uTexel.y)).x, b = texture(uCurl, uv + vec2(0.0, uTexel.y)).x;
  float c = texture(uCurl, uv).x;
  vec2 g = 0.5 * vec2(abs(r) - abs(l), abs(b) - abs(t));
  g /= length(g) + 1e-4;
  vec2 v = texture(uVel, uv).xy + uDt * uCurlK * c * vec2(g.y, -g.x);
  vec2 p = uv * uDomain;
  vec2 n = vec2(
    cos(p.y * 9.0 + uTime * 0.9 + 1.7 * sin(p.x * 5.0 - uTime * 0.4)) + 0.7 * cos(p.y * 19.0 - p.x * 7.0 - uTime * 1.3),
    cos(p.x * 8.0 - uTime * 0.7 + 1.7 * sin(p.y * 6.0 + uTime * 0.5)) + 0.7 * cos(p.x * 21.0 + p.y * 6.0 + uTime * 1.1));
  v += uDt * uNoise * n * smoothstep(0.05, 0.6, texture(uDye, uv).x);
  float s = length(v);
  o = vec4(s > uMax ? v * uMax / s : v, 0.0, 1.0);
}`,

  divergence: `uniform sampler2D uVel;
uniform vec2 uTexel;
void main(){
  float l = texture(uVel, uv - vec2(uTexel.x, 0.0)).x, r = texture(uVel, uv + vec2(uTexel.x, 0.0)).x;
  float t = texture(uVel, uv - vec2(0.0, uTexel.y)).y, b = texture(uVel, uv + vec2(0.0, uTexel.y)).y;
  o = vec4(0.5 * (r - l + b - t), 0.0, 0.0, 1.0);
}`,

  // Jacobi. Pressão zero fora do domínio: borda aberta.
  pressure: `uniform sampler2D uP, uDiv;
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy), m = textureSize(uP, 0) - 1;
  float l = i.x > 0 ? texelFetch(uP, i - ivec2(1, 0), 0).x : 0.0;
  float r = i.x < m.x ? texelFetch(uP, i + ivec2(1, 0), 0).x : 0.0;
  float t = i.y > 0 ? texelFetch(uP, i - ivec2(0, 1), 0).x : 0.0;
  float b = i.y < m.y ? texelFetch(uP, i + ivec2(0, 1), 0).x : 0.0;
  o = vec4(0.25 * (l + r + t + b - texelFetch(uDiv, i, 0).x), 0.0, 0.0, 1.0);
}`,

  gradient: `uniform sampler2D uP, uVel;
uniform vec2 uTexel;
void main(){
  float l = texture(uP, uv - vec2(uTexel.x, 0.0)).x, r = texture(uP, uv + vec2(uTexel.x, 0.0)).x;
  float t = texture(uP, uv - vec2(0.0, uTexel.y)).x, b = texture(uP, uv + vec2(0.0, uTexel.y)).x;
  o = vec4(texture(uVel, uv).xy - 0.5 * vec2(r - l, b - t), 0.0, 1.0);
}`,

  // Quadro final: máscara dura (bicúbica + fwidth) e balão pré-multiplicado sobre preto.
  composite: `uniform sampler2D uDye, uTexA, uTexB;
uniform vec2 uDomain, uSize, uDyeRes;
uniform vec4 uBox;
uniform float uPad, uCut, uWipe, uShowA, uShowB;
float ink(vec2 st){
  vec2 q = st * uDyeRes - 0.5, i = floor(q), f = q - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - 0.5 + w1 / g0) / uDyeRes, b = (i + 1.5 + w3 / g1) / uDyeRes;
  return g0.y * (g0.x * texture(uDye, a).x + g1.x * texture(uDye, vec2(b.x, a.y)).x)
       + g1.y * (g0.x * texture(uDye, vec2(a.x, b.y)).x + g1.x * texture(uDye, b).x);
}
void main(){
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uSize;
  float d = ink((p + uPad) / uDomain) - uCut;
  float m = smoothstep(-0.75, 0.75, d / max(fwidth(d), 1e-5));
  vec2 t = (p - uBox.xy) / uBox.zw;
  vec2 gx = dFdx(t), gy = dFdy(t);
  vec3 c = vec3(0.0);
  if (m > 0.0 && t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
    vec3 a = textureGrad(uTexA, t, gx, gy).rgb * uShowA;
    vec3 b = textureGrad(uTexB, t, gx, gy).rgb * uShowB;
    float front = mix(-0.12, 1.12, uWipe) + 0.035 * sin(t.y * 7.0 + uWipe * 6.0) + 0.02 * sin(t.y * 17.0 - uWipe * 9.0);
    float e = max(length(vec2(gx.x, gy.x)), 1e-5);
    c = mix(a, b, smoothstep(-e, e, front - t.x));
  }
  o = vec4(c * m, m);
}`,
};

/* ---------- WebGL ---------- */

function createRenderer(canvas, strict) {
  const gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'high-performance', failIfMajorPerformanceCaveat: strict,
  });
  if (!gl || gl.isContextLost()) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;

  const vao = gl.createVertexArray();
  const fbos = new Set();
  const programs = {};

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = shader(gl.VERTEX_SHADER, VERT);
  for (const name in FRAG) {
    const fs = shader(gl.FRAGMENT_SHADER, HEAD + FRAG[name]);
    const id = gl.createProgram();
    gl.attachShader(id, vs);
    gl.attachShader(id, fs);
    gl.linkProgram(id);
    programs[name] = { id, fs, u: {} };
  }
  for (const name in programs) {
    const { id, fs, u } = programs[name];
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) return null;
    for (let i = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i--;) {
      const key = gl.getActiveUniform(id, i).name;
      u[key.replace('[0]', '')] = gl.getUniformLocation(id, key);
    }
    gl.deleteShader(fs);
  }
  gl.deleteShader(vs);

  const makeTarget = (w, h, two, filter) => {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    const attempt = (internal, format) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    };
    const ok = attempt(two ? gl.RG16F : gl.R16F, two ? gl.RG : gl.RED) || attempt(gl.RGBA16F, gl.RGBA);
    if (!ok) { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); return null; }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const t = { tex, fbo, w, h };
    fbos.add(t);
    return t;
  };
  const freeTarget = (t) => {
    if (!t || !fbos.delete(t)) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  };

  let prog = null;
  let unit = 0;
  gl.bindVertexArray(vao);

  return {
    gl, makeTarget, freeTarget,
    use(name) { prog = programs[name]; unit = 0; gl.useProgram(prog.id); return this; },
    f(k, ...v) { gl[`uniform${v.length}f`](prog.u[k], ...v); return this; },
    i(k, v) { gl.uniform1i(prog.u[k], v); return this; },
    v4(k, arr) { gl.uniform4fv(prog.u[k], arr); return this; },
    tex(k, t) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(prog.u[k], unit++);
      return this;
    },
    draw(target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target ? target.w : canvas.width, target ? target.h : canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    makeImage(source) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (source) {
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    },
    free() {
      for (const t of [...fbos]) freeTarget(t);
      for (const n in programs) gl.deleteProgram(programs[n].id);
      gl.deleteVertexArray(vao);
    },
  };
}

/* ---------- utilidades ---------- */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Catmull-Rom por uma lista de pontos, t em 0..1
function along(pts, t) {
  const n = pts.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const u = f - i;
  const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]];
  return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u
    + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u
    + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
}

/* ---------- montagem ---------- */

export function mountLiquid(section, opts = {}) {
  const canvas = section && section.querySelector('canvas.liquid');
  const words = section ? [...section.querySelectorAll('svg.word')] : [];
  if (!canvas || !words.length || typeof matchMedia !== 'function') return null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return null;

  const fixed = Number.isFinite(opts.frames);
  let r = null;
  try { r = createRenderer(canvas, !fixed); } catch { r = null; }
  if (!r) return null;

  const base = new URL(opts.base || '../img/balloon/', import.meta.url);
  const coarse = matchMedia('(hover: none), (pointer: coarse)');
  const rand = mulberry(opts.seed ?? (Math.random() * 2 ** 32));
  const phase = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const ac = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { passive: true, signal: ac.signal });

  let material = MATERIALS.includes(section.dataset.material) ? section.dataset.material : 'foil';
  let geo = null;              // medidas em uso; só refeitas quando `dirty`
  let dirty = true;
  let F = null;                // campos da simulação
  let images = new Map();      // arquivo -> { tex } | { promise }
  let blank = null;
  let shown = null;            // { key, layout } em tela
  let next = null;             // idem, entrando na troca
  let wipe = 0;
  let scale = 1;
  let iters = CFG.pressureIters;
  let raf = 0;
  let last = 0;
  let time = 0;                // tempo de simulação
  let frame = 0;
  let ready = false;           // já há quadro bom na tela
  let paused = false;
  let visible = true;
  let lost = false;
  let dead = false;
  let slow = 16;
  let slowCount = 0;

  /* ----- medidas ----- */

  function measure() {
    dirty = false;
    const c = canvas.getBoundingClientRect();
    if (c.width < 2 || c.height < 2) return false;
    let svg = null;
    let b = null;
    for (const w of words) {
      const q = w.getBoundingClientRect();
      if (q.width > 1 && q.height > 1) { svg = w; b = q; break; }
    }
    if (!svg) return false;
    // área realmente desenhada dentro da caixa (preserveAspectRatio xMidYMid meet)
    const vb = svg.viewBox.baseVal;
    const k = Math.min(b.width / vb.width, b.height / vb.height);
    const unit = Math.min(c.width, c.height);
    const w = vb.width * k;
    const h = vb.height * k;
    const text = section.querySelector('.hero-bottom')?.getBoundingClientRect();
    const prev = geo;
    geo = {
      left: c.left, top: c.top, cw: c.width, ch: c.height, unit,
      W: c.width / unit, H: c.height / unit,
      box: [(b.left + (b.width - w) / 2 - c.left) / unit, (b.top + (b.height - h) / 2 - c.top) / unit, w / unit, h / unit],
      layout: svg.classList.contains('word-tall') ? 'tall' : 'wide',
      wordPx: w,
      dryY: (text ? text.top - c.top : c.height * 2) / unit, // onde começa a faixa de texto
      rad: CFG.radius * Math.sqrt(c.width * c.height) / unit,
    };
    if (!prev || prev.cw !== geo.cw || prev.ch !== geo.ch) allocate();
    sizeCanvas();
    want();
    return true;
  }

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, CFG.maxDpr);
    const s = Math.max(Math.min(dpr, CFG.minScale), dpr * scale);
    const w = Math.round(geo.cw * s);
    const h = Math.round(geo.ch * s);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function allocate() {
    const { gl } = r;
    const D = [geo.W + 2 * CFG.pad, geo.H + 2 * CFG.pad];
    // teto para telas muito alongadas
    const lim = Math.min(1, 3 / Math.max(...D));
    const dim = (n) => D.map((v) => Math.max(8, Math.round(v * n * lim)));
    const [vw, vh] = dim(CFG.velRes);
    const [dw, dh] = dim(CFG.dyeRes);
    const old = F;
    const pair = (w, h, two, f) => ({ a: r.makeTarget(w, h, two, f), b: r.makeTarget(w, h, two, f) });
    F = {
      D,
      vel: pair(vw, vh, true, gl.LINEAR),
      dye: pair(dw, dh, false, gl.LINEAR),
      p: pair(vw, vh, false, gl.NEAREST),
      div: r.makeTarget(vw, vh, false, gl.NEAREST),
      curl: r.makeTarget(vw, vh, false, gl.NEAREST),
    };
    if (old) {
      // redimensionou: a mancha é esticada para o novo quadro em vez de sumir
      for (const k of ['vel', 'dye']) if (old[k].a && F[k].a) r.use('copy').tex('uSrc', old[k].a.tex).draw(F[k].a);
      for (const k of ['vel', 'dye', 'p']) { r.freeTarget(old[k].a); r.freeTarget(old[k].b); }
      r.freeTarget(old.div);
      r.freeTarget(old.curl);
    }
  }

  const complete = () => F && F.div && F.curl && ['vel', 'dye', 'p'].every((k) => F[k].a && F[k].b);
  const swap = (p) => { const t = p.a; p.a = p.b; p.b = t; };

  /* ----- texturas dos balões ----- */

  function fileFor(mat) {
    const need = geo.wordPx * Math.min(window.devicePixelRatio || 1, CFG.maxDpr);
    const small = FILES[geo.layout].s;
    const save = navigator.connection && navigator.connection.saveData;
    return `${geo.layout}-${mat}-${save || need <= small * 1.2 ? 's' : 'l'}`;
  }

  function load(key) {
    let e = images.get(key);
    if (e) return e.promise;
    e = { tex: null, promise: null };
    images.set(key, e);
    const img = new Image();
    img.decoding = 'async';
    img.src = new URL(`${key}.webp`, base).href;
    e.promise = img.decode().then(() => {
      if (dead || lost || images.get(key) !== e) return false;
      e.tex = r.makeImage(img);
      return true;
    }, () => { images.delete(key); return false; });
    return e.promise;
  }

  // Garante que o arquivo certo (material, formato, tamanho) esteja ou entre em tela.
  function want() {
    const key = fileFor(material);
    const layout = geo.layout;
    const target = next || shown;
    if (target && target.key === key) return;
    load(key).then((ok) => {
      if (dead || lost || !geo || fileFor(material) !== key) return;
      if (!ok) { if (!shown) fail(); return; }
      if ((next || shown || {}).key === key) return;
      const item = { key, layout, material };
      if (shown && shown.layout === layout && shown.material !== material && raf) {
        if (next) shown = next;
        next = item;
        wipe = 0;
      } else {
        shown = item;
        next = null;
        wipe = 0;
      }
      prune();
      if (raf) return;
      if (ready) composite(); else wake();
    });
  }

  // Mantém na GPU só os arquivos do formato atual.
  function prune() {
    for (const [key, e] of images) {
      if (!e.tex || key.startsWith(geo.layout) || key === shown?.key || key === next?.key) continue;
      r.gl.deleteTexture(e.tex);
      images.delete(key);
    }
  }

  /* ----- emissores ----- */

  const makeEmitter = () => ({ x: 0, y: 0, vx: 0, vy: 0, live: false, grow: 0 });
  const hand = makeEmitter();
  const wander = [makeEmitter(), makeEmitter()];
  const intro = [makeEmitter(), makeEmitter(), makeEmitter()];
  const queue = [];                 // pontos do ponteiro desde o último quadro
  let target = null;                // último ponto conhecido
  let lastInput = -1e9;             // em tempo de simulação (s)
  let introT = 0;
  let wanderT = 0;
  let wanderGrow = 0;
  const seg = new Float32Array(MAX_SEG * 4);
  const par = new Float32Array(MAX_SEG * 4);
  let nSeg = 0;

  function stroke(e, x, y, dt, size, amount) {
    if (!e.live) { e.x = x; e.y = y; e.vx = e.vy = 0; e.live = true; }
    const k = 1 - Math.exp(-dt * 30);
    e.vx += ((x - e.x) / dt - e.vx) * k;
    e.vy += ((y - e.y) / dt - e.vy) * k;
    const speed = Math.hypot(e.vx, e.vy);
    const lim = Math.min(1, CFG.maxSpeed / (speed * CFG.push + 1e-6)) * CFG.push;
    if (nSeg < MAX_SEG && size > 0.02) {
      const o = nSeg++ * 4;
      seg.set([e.x, e.y, x, y], o);
      par.set([geo.rad * size * (0.72 + 0.6 * smooth(speed / 2.6)), e.vx * lim, e.vy * lim, amount], o);
    }
    e.x = x;
    e.y = y;
  }

  // Gesto de abertura: dois traços longos que cruzam a palavra e um terceiro que a percorre.
  function introPaths() {
    const { W, H, box: [bx, by, bw, bh] } = geo;
    const w = (x, y) => [bx + bw * x, by + bh * y];
    const s = (x, y) => [W * x, H * y];
    return [
      { at: 0, dur: 1.05, size: 1.25, pts: [s(0.2, -0.1), w(0.25, 0.12), w(0.42, 0.62), w(0.66, 0.72), s(0.84, 1.1)] },
      { at: 0.08, dur: 1.05, size: 1.3, pts: [s(0.95, -0.1), w(0.8, 0.2), w(0.55, 0.32), w(0.3, 0.66), s(0.1, 0.86)] },
      { at: 0.3, dur: 0.8, size: 1.05, pts: [w(0.14, 0.4), w(0.36, 0.3), w(0.6, 0.6), w(0.86, 0.45)] },
    ];
  }

  // Dois autônomos em contrafase: um percorre as letras, o outro puxa línguas para as bordas.
  function wanderAt(i, t) {
    const { H, box: [bx, by, bw, bh], dryY, rad, layout } = geo;
    if (i === 0) {
      return [
        bx + bw * (0.5 + 0.47 * Math.sin(t * 0.66 + phase[0])),
        by + bh * (0.5 + 0.34 * Math.sin(t * 1.9 + phase[1])),
      ];
    }
    const amp = Math.min(H * 0.62, bh * 1.7);
    const y = by + bh * (layout === 'tall' ? 0.3 : 0.5)
      + amp * (0.62 * Math.sin(t * 1.15 + phase[2]) + 0.38 * Math.sin(t * 1.93 + phase[1]));
    return [
      bx + bw * (0.5 - 0.48 * Math.sin(t * 0.66 + phase[0] + 0.5 * Math.sin(t * 0.31))),
      // em pé o texto ocupa a largura toda: as línguas sobem, em vez de descer sobre ele
      layout === 'tall' ? Math.min(y, dryY - rad) : y,
    ];
  }

  function emit(dt) {
    nSeg = 0;
    const since = time - lastInput;

    // ponteiro: a cabeça persegue o cursor com um atraso curto, o que arredonda as curvas
    if (target && since < 1.4) {
      const pts = queue.length ? queue.splice(0) : [target];
      const step = Math.max(1, Math.ceil(pts.length / 2));
      const used = pts.filter((_, i) => (pts.length - 1 - i) % step === 0);
      const sub = dt / used.length;
      const k = 1 - Math.exp(-sub / 0.035);
      hand.grow = Math.min(1, hand.grow + dt * 9);
      const size = hand.grow * (1 - smooth((since - 0.25) / 1.1));
      for (const [px, py] of used) {
        if (!hand.live) { hand.x = px; hand.y = py; hand.vx = hand.vy = 0; hand.live = true; }
        stroke(hand, hand.x + (px - hand.x) * k, hand.y + (py - hand.y) * k, sub, size, 1.2);
      }
    } else {
      queue.length = 0;
      hand.live = false;
      hand.grow = 0;
    }

    // abertura
    if (introT < 1.4) {
      introT += dt;
      introPaths().forEach((g, i) => {
        const t = (introT - g.at) / g.dur;
        if (t < 0 || t > 1) return;
        const e = t * 0.55 + smooth(t) * 0.45;
        const [x, y] = along(g.pts, e);
        stroke(intro[i], x, y, dt, g.size * smooth(t * 5) , 1.05);
      });
    }

    // autônomo: assume depois do tempo ocioso e larga na hora em que o ponteiro volta
    const wait = (coarse.matches ? CFG.idleTouch : CFG.idle) / 1000;
    if (introT > 0.95 && since > wait) {
      wanderT += dt;
      wanderGrow = Math.min(1, wanderGrow + dt * 1.6);
      wander.forEach((e, i) => {
        const [x, y] = wanderAt(i, wanderT);
        const breathe = (geo.layout === 'wide' ? 1.4 : 1.2) + 0.24 * Math.sin(wanderT * 1.9 + phase[i + 1]);
        stroke(e, x, y, dt, smooth(wanderGrow) * breathe, 1.45);
      });
    } else {
      wander.forEach((e) => { e.live = false; });
      wanderGrow = 0;
    }
  }

  function pointer(cx, cy) {
    if (!geo || paused || !raf) return;
    if (time - lastInput > 1.4) { hand.live = false; hand.grow = 0; queue.length = 0; }
    target = [(cx - geo.left) / geo.unit, (cy - geo.top) / geo.unit];
    if (queue.length < 32) queue.push(target);
    lastInput = time;
  }

  /* ----- passo e quadro ----- */

  function step(dt) {
    time += dt;
    emit(dt);
    const { D, vel, dye, p, div, curl } = F;
    const tx = 1 / vel.a.w;
    const ty = 1 / vel.a.h;

    if (nSeg) {
      for (const [f, isDye] of [[vel, 0], [dye, 1]]) {
        r.use('splat').tex('uSrc', f.a.tex).f('uDomain', D[0], D[1]).f('uPad', CFG.pad).f('uDt', dt)
          .f('uTime', time).i('uIsDye', isDye).i('uN', nSeg).v4('uSeg', seg).v4('uPar', par).draw(f.b);
        swap(f);
      }
    }
    r.use('curl').tex('uVel', vel.a.tex).f('uTexel', tx, ty).draw(curl);
    r.use('force').tex('uVel', vel.a.tex).tex('uCurl', curl.tex).tex('uDye', dye.a.tex)
      .f('uTexel', tx, ty).f('uDomain', D[0], D[1]).f('uDt', dt).f('uCurlK', CFG.curl)
      .f('uNoise', CFG.noise).f('uTime', time + phase[0]).f('uMax', CFG.maxSpeed).draw(vel.b);
    swap(vel);
    r.use('divergence').tex('uVel', vel.a.tex).f('uTexel', tx, ty).draw(div);
    for (let i = 0; i < iters; i++) {
      r.use('pressure').tex('uP', p.a.tex).tex('uDiv', div.tex).draw(p.b);
      swap(p);
    }
    r.use('gradient').tex('uP', p.a.tex).tex('uVel', vel.a.tex).f('uTexel', tx, ty).draw(vel.b);
    swap(vel);

    const byHand = target && time - lastInput < 1.4;
    const dry = (byHand ? CFG.dryHand : CFG.dryAuto)[geo.layout === 'tall' ? 1 : 0];
    const advect = (f, decay, fade, spread) => {
      r.use('advect').tex('uSrc', f.a.tex).tex('uVel', vel.a.tex).f('uDomain', D[0], D[1])
        .f('uDt', dt).f('uDecay', decay).f('uFade', fade).f('uSpread', spread)
        .f('uDry', dry).f('uDryY', (geo.dryY + CFG.pad) / D[1]).draw(f.b);
    };
    advect(vel, CFG.velDecay, 0, 0);
    advect(dye, CFG.dyeDecay, CFG.dyeFade, CFG.dyeSpread);
    swap(vel);
    swap(dye);
  }

  function composite() {
    if (!shown || !geo || !complete()) return;
    const texOf = (it) => (it && it.layout === geo.layout && images.get(it.key)?.tex) || null;
    const a = texOf(shown);
    const b = texOf(next);
    const { gl } = r;
    r.use('composite').tex('uDye', F.dye.a.tex).tex('uTexA', a || blank).tex('uTexB', b || blank)
      .f('uDomain', F.D[0], F.D[1]).f('uSize', geo.W, geo.H).f('uDyeRes', F.dye.a.w, F.dye.a.h)
      .f('uBox', ...geo.box).f('uPad', CFG.pad).f('uCut', CFG.threshold)
      .f('uWipe', next ? smooth(wipe) : 0).f('uShowA', a ? 1 : 0).f('uShowB', b ? 1 : 0);
    gl.disable(gl.BLEND);
    r.draw(null);
  }

  // Quadros lentos: primeiro menos pixels, depois menos iterações de pressão.
  function adapt(ms) {
    if (fixed || ms > 250) return;
    slow += (ms - slow) * 0.06;
    slowCount = slow > CFG.slowFrame ? slowCount + 1 : 0;
    if (slowCount < 40) return;
    slowCount = 0;
    slow = 16;
    const dpr = Math.min(window.devicePixelRatio || 1, CFG.maxDpr);
    if (dpr * scale > CFG.minScale + 0.01) { scale *= 0.8; sizeCanvas(); } else iters = 12;
  }

  function tick(now) {
    raf = 0;
    if (!active()) return;
    if (dirty && !measure()) { raf = requestAnimationFrame(tick); return; }
    if (!complete()) { fail(); return; }
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = fixed ? 1 / 60 : clamp(ms / 1000, 1 / 240, 1 / 30);
    adapt(ms);
    step(dt);
    if (next) {
      wipe += dt / CFG.wipe;
      if (wipe >= 1) { shown = next; next = null; wipe = 0; }
    }
    composite();
    frame++;
    if (!ready) { ready = true; section.classList.add('liquid-on'); }
    if (!fixed || frame < opts.frames) raf = requestAnimationFrame(tick);
  }

  /* ----- ciclo de vida ----- */

  const active = () => !dead && !lost && !paused && visible && !document.hidden && !!shown
    && !(fixed && frame >= opts.frames);

  function wake() {
    if (raf || !active()) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }
  function sleep() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (next) { shown = next; next = null; wipe = 0; if (!lost && !dead) composite(); }
  }
  const sync = () => { if (active()) wake(); else sleep(); };

  // Medida nova com o laço parado (pausado): refaz só o quadro final.
  let pending = 0;
  function invalidate() {
    dirty = true;
    if (raf || pending || dead || lost) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (dead || lost || raf || !dirty) return;
      if (measure() && ready) composite();
    });
  }

  function fail() {
    sleep();
    ready = false;
    section.classList.remove('liquid-on');
  }

  function destroy() {
    if (dead) return;
    fail();
    dead = true;
    if (pending) cancelAnimationFrame(pending);
    ac.abort();
    ro.disconnect();
    io.disconnect();
    for (const e of images.values()) if (e.tex) r.gl.deleteTexture(e.tex);
    images.clear();
    r.gl.deleteTexture(blank);
    r.free();
    F = null;
  }

  on(section, 'pointermove', (e) => { if (e.pointerType !== 'touch') pointer(e.clientX, e.clientY); });
  on(section, 'pointerdown', (e) => pointer(e.clientX, e.clientY));
  // touchmove passivo continua chegando durante a rolagem; pointermove seria cancelado
  on(section, 'touchmove', (e) => { const t = e.touches[0]; if (t) pointer(t.clientX, t.clientY); });
  on(section, 'pointerleave', () => { if (time - lastInput < 1.4) lastInput = Math.min(lastInput, time - 0.25); });
  on(window, 'scroll', () => { dirty = true; });
  on(window, 'resize', invalidate);
  on(window, 'load', invalidate);
  on(document, 'visibilitychange', sync);
  on(reduced, 'change', () => { if (reduced.matches) destroy(); });
  if (document.fonts) document.fonts.ready.then(invalidate);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    fail();
    F = null;
    geo = null;
    shown = next = null;
    images = new Map();
  }, { signal: ac.signal });
  canvas.addEventListener('webglcontextrestored', () => {
    try { r = createRenderer(canvas, false); } catch { r = null; }
    if (!r) { r = { gl: canvas.getContext('webgl2'), free() {} }; return; }
    lost = false;
    begin();
  }, { signal: ac.signal });

  const ro = new ResizeObserver(invalidate);
  const io = new IntersectionObserver((list) => {
    visible = list[list.length - 1].isIntersecting;
    sync();
  });

  function begin() {
    blank = r.makeImage(null);
    introT = 0;
    lastInput = -1e9;
    invalidate();
  }

  canvas.style.width = '100%';
  canvas.style.height = '100%';
  begin();
  ro.observe(section);
  words.forEach((w) => ro.observe(w));
  io.observe(section);

  return {
    setMaterial(name) {
      if (dead || !MATERIALS.includes(name) || name === material) return;
      material = name;
      if (geo && !lost) want();
    },
    pause() { paused = true; sync(); },
    resume() { paused = false; sync(); },
    destroy,
    get running() { return raf !== 0; },
  };
}
