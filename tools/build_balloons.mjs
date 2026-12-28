// Gera os balões infláveis da palavra LUCAS (vinil e foil) em WebP com fundo transparente.
//
// Como funciona: cada letra vira uma malha de tecido soldada no contorno e inflada por pressão numa
// simulação massa-mola na GPU. As pregas da costura não são desenhadas: nascem da sobra de material
// na borda, como num balão de verdade. Depois a palavra é iluminada por path tracing num estúdio virtual.
//
// Uso:   node tools/build_balloons.mjs [--so wide-foil] [--letra S] [--previa pasta] [--saida pasta]
// Requer playwright e sharp, só como ferramentas. BALLOON_TOOLS aponta a pasta que contém node_modules
// com os dois; BALLOON_BROWSER troca o canal do navegador (padrão: msedge).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordmark } from '../src/wordmark.mjs';

const requires = [process.env.BALLOON_TOOLS && createRequire(path.resolve(process.env.BALLOON_TOOLS, 'x.js')),
  createRequire(import.meta.url), createRequire('/opt/npm-tools/x.js')].filter(Boolean);
const load = (name) => {
  for (const r of requires) { try { return r(name); } catch { /* tenta o próximo local */ } }
  throw new Error(`Pacote "${name}" não encontrado. Defina BALLOON_TOOLS com a pasta que tem node_modules.`);
};
const { chromium } = load('playwright');
const sharp = load('sharp');

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(arg('saida') ?? path.join(root, 'assets/img/balloon'));
const preview = arg('previa');
const only = arg('so');
const oneLetter = arg('letra');
const SIZES = { wide: { l: 2800, s: 1400 }, tall: { l: 1600, s: 800 } };
const LIMIT = { l: 300 * 1024, s: 110 * 1024 };

// ---------------------------------------------------------------------------------------------
// Código que roda dentro do navegador
// ---------------------------------------------------------------------------------------------
function pageMain() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('WebGL2 com alvo float é necessário');
  gl.getExtension('EXT_float_blend');

  const FULL = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const cache = {};
    return { p, u: (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
  };
  const texture = (w, h, data = null) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  };
  const target = (...texs) => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return f;
  };
  const bind = (prog, name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u(name), unit); };
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);

  // --- geometria plana -----------------------------------------------------------------------
  const flatten = (d) => {
    const tok = d.match(/[MLQZ]|-?[\d.]+/g); const segs = []; let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '';
    const line = (nx, ny) => { if (nx !== x || ny !== y) segs.push([x, y, nx, ny]); x = nx; y = ny; };
    while (i < tok.length) {
      if (/[MLQZ]/.test(tok[i])) cmd = tok[i++];
      if (cmd === 'Z') { line(sx, sy); continue; }
      const n = () => +tok[i++];
      if (cmd === 'M') { x = sx = n(); y = sy = n(); cmd = 'L'; }
      else if (cmd === 'L') line(n(), n());
      else { const x0 = x, y0 = y, cx = n(), cy = n(), ex = n(), ey = n();
        for (let k = 1; k <= 10; k++) { const t = k / 10, a = 1 - t; line(a * a * x0 + 2 * a * t * cx + t * t * ex, a * a * y0 + 2 * a * t * cy + t * t * ey); } }
    }
    return segs;
  };
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 974634777); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
  const blur = (a, W, H, sigma) => { // três médias móveis aproximam a gaussiana
    const r = Math.max(1, Math.round(sigma)); let src = Float32Array.from(a);
    for (let pass = 0; pass < 6; pass++) { const dst = new Float32Array(W * H); const horiz = pass % 2 === 0;
      const N = horiz ? W : H, M = horiz ? H : W, st = horiz ? 1 : W, sm = horiz ? W : 1;
      for (let m = 0; m < M; m++) { let sum = 0; const at = (k) => src[m * sm + Math.min(N - 1, Math.max(0, k)) * st];
        for (let k = -r; k <= r; k++) sum += at(k);
        for (let k = 0; k < N; k++) { dst[m * sm + k * st] = sum / (2 * r + 1); sum += at(k + r + 1) - at(k - r); } }
      src = dst; }
    return src;
  };

  // --- simulação do tecido inflado ------------------------------------------------------------
  const SIM = program(FULL, `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D X,P,R,M; uniform float press,damp,kc,kb,zk,ek; uniform vec2 res;
  layout(location=0) out vec4 oX; layout(location=1) out vec4 oP;
  void spring(ivec2 c,ivec2 o,vec3 x,vec2 r,vec3 m,float k,float comp,inout vec3 f){
    ivec2 q=c+o; if(q.x<0||q.y<0||q.x>=int(res.x)||q.y>=int(res.y))return;
    vec4 xq=texelFetch(X,q,0); if(xq.w<.5)return;
    vec2 d=texelFetch(R,q,0).xy-r; vec3 mm=.5*(m+texelFetch(M,q,0).xyz);
    float L=sqrt(max(1e-6,d.x*d.x*mm.x+2.*d.x*d.y*mm.y+d.y*d.y*mm.z));
    vec3 e=xq.xyz-x; float l=max(length(e),1e-5); float s=l-L;
    f+=e/l*s*(s<0.?k*comp:k);
  }
  void main(){
    ivec2 c=ivec2(gl_FragCoord.xy); vec4 x4=texelFetch(X,c,0);
    if(x4.w<.5){oX=vec4(0);oP=vec4(0);return;}
    vec3 x=x4.xyz, p=texelFetch(P,c,0).xyz; vec4 r=texelFetch(R,c,0), m=texelFetch(M,c,0); vec3 f=vec3(0);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ if(i==0&&j==0)continue; spring(c,ivec2(i,j),x,r.xy,m.xyz,(i*j==0)?.24:.15,kc,f); }
    // molas longas: rigidez à dobra
    spring(c,ivec2(2,0),x,r.xy,m.xyz,kb,1.,f);spring(c,ivec2(-2,0),x,r.xy,m.xyz,kb,1.,f);
    spring(c,ivec2(0,2),x,r.xy,m.xyz,kb,1.,f);spring(c,ivec2(0,-2),x,r.xy,m.xyz,kb,1.,f);
    vec4 a=texelFetch(X,c+ivec2(1,0),0),b=texelFetch(X,c-ivec2(1,0),0),d=texelFetch(X,c+ivec2(0,1),0),e=texelFetch(X,c-ivec2(0,1),0);
    vec3 du=(a.w>.5?a.xyz:x)-(b.w>.5?b.xyz:x), dv=(d.w>.5?d.xyz:x)-(e.w>.5?e.xyz:x);
    vec3 n=cross(du,dv); float nl=length(n); if(nl>1e-6)n/=nl;
    float seam=r.z; // 1 na aba soldada, 0 no corpo
    f+=n*press*(1.-seam);
    f.xy+=(r.xy-x.xy)*ek*seam; f.z-=x.z*zk*seam;
    vec3 nx=x+(x-p)*damp+f; if(nx.z<0.&&seam<.5)nx.z=0.;
    oX=vec4(nx,1); oP=vec4(x,1);
  }`);
  const SMOOTH = program(FULL, `#version 300 es
  precision highp float; precision highp sampler2D; uniform sampler2D X; uniform float amt; out vec4 o;
  void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 x=texelFetch(X,c,0); if(x.w<.5){o=vec4(0);return;}
    vec3 s=vec3(0); float w=0.; bool edge=false;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 q=texelFetch(X,c+ivec2(i,j),0); if(q.w<.5){edge=true;continue;} float k=(i==0?2.:1.)*(j==0?2.:1.); s+=q.xyz*k; w+=k; }
    o=vec4(edge?x.xyz:mix(x.xyz,s/w,amt),1); }`);

  const sims = {};
  function inflate(d, key, mat, seed) {
    if (sims[key]) return sims[key];
    const segs = flatten(d), h = mat.grid, pad = mat.dilate + 12;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of segs) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    const bx = x0, by = y0; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const W = Math.ceil((x1 - x0) / h) + 1, H = Math.ceil((y1 - y0) / h) + 1, N = W * H;
    let sd = new Float32Array(N); const cx = new Float32Array(N), cy = new Float32Array(N);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = x0 + i * h, py = y0 + j * h; let best = 1e18, inside = false, k = j * W + i;
      for (const [ax, ay, qx, qy] of segs) {
        const ex = qx - ax, ey = qy - ay, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)));
        const ux = ax + ex * t, uy = ay + ey * t, dd = (px - ux) ** 2 + (py - uy) ** 2;
        if (dd < best) { best = dd; cx[k] = ux; cy[k] = uy; }
        if ((ay > py) !== (qy > py) && px < ax + ex * (py - ay) / ey) inside = !inside;
      }
      sd[k] = inside ? -Math.sqrt(best) : Math.sqrt(best);
    }
    // vãos estreitos (o S): a linha média do vão não pode ser preenchida pela dilatação
    const carve = new Float32Array(N).fill(1e3);
    if (mat.gap) { const sk = [];
      for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (sd[k] <= h || sd[k] > mat.dilate + 8) continue;
        for (const q of [k + 1, k + W]) if (Math.hypot(cx[k] - cx[q], cy[k] - cy[q]) > 1.8 * sd[k]) { sk.push([i, j]); break; } }
      const r = Math.ceil(36 / h);
      for (const [i, j] of sk) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u; carve[k] = Math.min(carve[k], Math.hypot(a, b) * h); } }
    const near = sd; sd = blur(sd.map((v) => v - mat.dilate), W, H, mat.round / h);
    if (mat.gap) sd = blur(sd.map((v, k) => Math.max(v, near[k] > -4 ? 13 - carve[k] : -1e3)), W, H, 4);
    // vértices da borda são puxados para cima do contorno, para a costura não ter degraus
    const rest = new Float32Array(N * 4), on = new Uint8Array(N);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let px = x0 + i * h, py = y0 + j * h; let s = sd[k];
      const gx = (sd[k + (i < W - 1 ? 1 : 0)] - sd[k - (i > 0 ? 1 : 0)]) / (2 * h), gy = (sd[k + (j < H - 1 ? W : 0)] - sd[k - (j > 0 ? W : 0)]) / (2 * h), g = Math.hypot(gx, gy) || 1;
      if (s < 0.55 * h) { on[k] = 1; if (s > -0.45 * h) { px -= gx / g * s / Math.max(g, .5); py -= gy / g * s / Math.max(g, .5); s = 0; } }
      rest[k * 4] = px; rest[k * 4 + 1] = py; rest[k * 4 + 2] = s > -mat.rim ? 1 : 0; rest[k * 4 + 3] = -s; }
    // membrana (Poisson) só para descobrir a direção "através" do traço
    let u = new Float32Array(N); { const om = 1.94; for (let it = 0; it < 260; it++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (on[k] && sd[k] < 0) u[k] += om * ((u[k - 1] + u[k + 1] + u[k - W] + u[k + W] + 1) / 4 - u[k]); } }
    const jx = new Float32Array(N), jy = new Float32Array(N), jz = new Float32Array(N);
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!on[k]) continue; const gx = u[k + 1] - u[k - 1], gy = u[k + W] - u[k - W]; jx[k] = gx * gx; jy[k] = gx * gy; jz[k] = gy * gy; }
    const sg = 26 / h, bxx = blur(jx, W, H, sg), bxy = blur(jy, W, H, sg), byy = blur(jz, W, H, sg);
    const metric = new Float32Array(N * 4), pos = new Float32Array(N * 4); let um = 0; for (const v of u) um = Math.max(um, v);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!on[k]) continue;
      const a = bxx[k], b = bxy[k], c = byy[k], tr = a + c + 1e-9, df = Math.sqrt((a - c) ** 2 + 4 * b * b), coh = df / tr, th = 0.5 * Math.atan2(2 * b, a - c), nx = Math.cos(th), ny = Math.sin(th);
      const depth = Math.max(0, rest[k * 4 + 3]), px = rest[k * 4], py = rest[k * 4 + 1];
      const n1 = noise((px - bx) / 52, (py - by) / 52, seed), n2 = noise((px - bx) / 21, (py - by) / 21, seed + 9), irregular = 0.15 + 2.2 * n1 * n1 + 1.1 * n2 * n2;
      let al = mat.along + mat.pucker * Math.exp(-depth / mat.puckerLen) * irregular * (rest[k * 4 + 2] ? mat.rimPucker : 1), ac = mat.across;
      const crumple = mat.crumple * ((noise(px / 9, py / 9, seed + 1) - .5) + (noise(px / 23, py / 23, seed + 2) - .5) * 1.3);
      al += crumple; ac += crumple;
      const mid = (al + ac) / 2, A = mid - (ac - al) / 2 * coh, C = mid + (ac - al) / 2 * coh, A2 = A * A, C2 = C * C;
      metric[k * 4] = A2 + (C2 - A2) * nx * nx; metric[k * 4 + 1] = (C2 - A2) * nx * ny; metric[k * 4 + 2] = A2 + (C2 - A2) * ny * ny;
      pos[k * 4] = px; pos[k * 4 + 1] = py; pos[k * 4 + 2] = Math.sqrt(u[k] / um) * 60 + (noise(px / 14, py / 14, seed + 5) - .5) * 9 + (hash(i, j, seed + 6) - .5) * .6; pos[k * 4 + 3] = 1; }
    const R = texture(W, H, rest), M = texture(W, H, metric);
    let A = [texture(W, H, pos), texture(W, H, pos)], B = [texture(W, H), texture(W, H)]; let fa = target(...A), fb = target(...B);
    gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(SIM.p); bind(SIM, 'R', 2, R); bind(SIM, 'M', 3, M); gl.uniform2f(SIM.u('res'), W, H);
    gl.uniform1f(SIM.u('kc'), mat.kc); gl.uniform1f(SIM.u('kb'), mat.kb); gl.uniform1f(SIM.u('zk'), mat.zk); gl.uniform1f(SIM.u('ek'), mat.ek);
    for (let s = 0; s < mat.steps; s++) { const t = s / mat.steps;
      gl.uniform1f(SIM.u('press'), mat.press * (t < .55 ? 2.2 : 1)); gl.uniform1f(SIM.u('damp'), t < .8 ? .992 : .96);
      bind(SIM, 'X', 0, A[0]); bind(SIM, 'P', 1, A[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.drawArrays(gl.TRIANGLES, 0, 3);
      [A, B] = [B, A]; [fa, fb] = [fb, fa]; if (s % 400 === 399) gl.finish(); }
    gl.useProgram(SMOOTH.p); gl.uniform1f(SMOOTH.u('amt'), 1);
    let src = A[0], dst = B[0];
    for (let s = 0; s < mat.smooth; s++) { const f = target(dst); bind(SMOOTH, 'X', 0, src); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f); [src, dst] = [dst, src]; }
    const idx = [];
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i, q = [k, k + 1, k + W + 1, k + W], v = q.filter((z) => on[z]);
      if (v.length === 4) (i + j) % 2 ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[1], q[3], q[1], q[2], q[3]); else if (v.length === 3) idx.push(...v); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    const buf = new Float32Array(N * 4); const f = target(src); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, buf); gl.deleteFramebuffer(f);
    let zmax = 0, bad = 0; for (let k = 0; k < N; k++) if (on[k]) { if (!Number.isFinite(buf[k * 4 + 2])) bad++; zmax = Math.max(zmax, buf[k * 4 + 2]); }
    return (sims[key] = { X: src, R, W, H, ib, n: idx.length, bx, by, zmax, bad });
  }

  // --- malha -> campo de altura + normal --------------------------------------------------------
  const GBUF = program(`#version 300 es
  precision highp float; precision highp sampler2D; uniform sampler2D X,R; uniform int W; uniform vec4 view; uniform vec3 off; out vec3 n; out float z; out vec2 q; out float dep;
  vec4 at(ivec2 c){ivec2 s=textureSize(X,0);if(c.x<0||c.y<0||c.x>=s.x||c.y>=s.y)return vec4(0);return texelFetch(X,c,0);}
  void main(){ ivec2 c=ivec2(gl_VertexID%W,gl_VertexID/W); vec3 x=at(c).xyz;
    vec4 a=at(c+ivec2(1,0)),b=at(c-ivec2(1,0)),d=at(c+ivec2(0,1)),e=at(c-ivec2(0,1));
    vec3 du=(a.w>.5?a.xyz:x)-(b.w>.5?b.xyz:x), dv=(d.w>.5?d.xyz:x)-(e.w>.5?e.xyz:x);
    n=cross(du,dv); n/=max(length(n),1e-6); z=x.z; vec4 r=texelFetch(R,c,0); q=r.xy; dep=r.w;
    vec2 p=(x.xy+off.xy-view.xy)/view.zw; gl_Position=vec4(p*2.-1.,-(x.z+off.z)/400.,1); }`,
  `#version 300 es
  precision highp float; in vec3 n; in float z; in vec2 q; in float dep; uniform vec3 off; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
  void main(){ vec3 m=normalize(n); if(m.z<0.)m=-m; o=vec4(m.xy,z,off.z+1000.); o2=vec4(q,dep,0); }`);

  // --- iluminação: path tracing sobre o campo de altura -----------------------------------------
  const TRACE = program(FULL, `#version 300 es
  precision highp float; precision highp sampler2D; precision highp int;
  uniform sampler2D G,Q; uniform vec4 view; uniform vec2 gres,ores; uniform int frame,foil; out vec4 o;
  uint st; float rnd(){ st=st*747796405u+2891336453u; uint w=((st>>((st>>28u)+4u))^st)*277803737u; return float((w>>22u)^w)/4294967296.; }
  float h2(vec2 p){ p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x*7.13); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
  vec4 G_(vec2 p){ vec2 t=(p-view.xy)/view.zw; if(t.x<0.||t.y<0.||t.x>=1.||t.y>=1.)return vec4(0); return texelFetch(G,ivec2(t*gres),0); }
  float box(vec3 d,vec3 c,vec3 u,vec2 s,float soft){ // softbox retangular visto na direção d
    c=normalize(c); u=normalize(u-c*dot(u,c)); vec3 v=cross(c,u); float k=dot(d,c); if(k<=0.)return 0.;
    vec2 q=abs(vec2(dot(d,u),dot(d,v))/k)-s; return smoothstep(soft,-soft,max(q.x,q.y)); }
  vec3 env(vec3 d){ // x direita, y PARA CIMA, z para a câmera
    if(foil==1){
      vec3 c=mix(vec3(.07,.07,.20),vec3(.33,.33,.50),smoothstep(-.7,.8,d.y+.25*sin(d.x*7.)));
      c+=vec3(9.,9.5,10.)*box(d,vec3(-.35,.95,.55),vec3(1,0,0),vec2(.70,.13),.03);
      c+=vec3(5.,5.4,6.)*box(d,vec3(.75,.55,.75),vec3(.3,1,0),vec2(.50,.10),.03);
      c+=vec3(3.4,3.6,4.2)*box(d,vec3(-1.,.15,.5),vec3(0,1,0),vec2(.8,.06),.03);
      c+=vec3(.55,.60,.80)*box(d,vec3(.1,.35,1.),vec3(1,.1,0),vec2(.55,.22),.16);
      c+=vec3(1.1,.20,1.1)*box(d,vec3(1.,-.25,.40),vec3(0,1,0),vec2(.7,.16),.10);
      c+=vec3(.10,.55,1.2)*box(d,vec3(-.8,-.45,.6),vec3(0,1,0),vec2(.4,.4),.12);
      c+=vec3(1.5,1.2,2.6)*box(d,vec3(.1,-1.,.35),vec3(1,0,0),vec2(1.2,.10),.05);
      return c; }
    vec3 c=mix(vec3(.07,.065,.11),vec3(.30,.30,.36),smoothstep(-.7,.9,d.y));
    c+=vec3(5.6,5.6,5.7)*box(d,vec3(-.45,1.,.50),vec3(1,0,0),vec2(.75,.36),.14);
    c+=vec3(1.0,1.0,1.08)*box(d,vec3(-1.,.35,.45),vec3(0,1,0),vec2(.8,.3),.12);
    c+=vec3(.42,.38,.62)*box(d,vec3(1.,-.1,.3),vec3(0,1,0),vec2(.8,.3),.15);
    return c; }
  bool march(vec3 p,vec3 d,out vec3 hp,out vec4 hg){
    float t=1.2+rnd()*1.2, s=1.6; 
    for(int i=0;i<44;i++){ vec3 q=p+d*t; vec4 g=G_(q.xy);
      if(g.w>0.){ float z=q.z-(g.w-1000.); if(abs(z)<g.z-.35){ hp=vec3(q.xy,(g.w-1000.)+sign(z)*g.z); hg=g; if(z<0.)hg.w=-g.w; return true; } }
      if(q.z>170.&&d.z>0.)return false; t+=s; s*=1.095; }
    return false; }
  vec3 nrm(vec4 g){ return normalize(vec3(g.xy,sqrt(max(.0004,1.-dot(g.xy,g.xy)))*(g.w<0.?-1.:1.))); }
  void basis(vec3 n,out vec3 a,out vec3 b){ a=normalize(abs(n.z)<.99?cross(n,vec3(0,0,1)):vec3(1,0,0)); b=cross(n,a); }
  vec3 ggx(vec3 n,float r){ float a=r*r,u=rnd(),v=rnd()*6.2832; float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c); vec3 x,y; basis(n,x,y); return normalize(x*s*cos(v)+y*s*sin(v)+n*c); }
  vec3 cosd(vec3 n){ float u=rnd(),v=rnd()*6.2832,r=sqrt(u); vec3 x,y; basis(n,x,y); return normalize(x*r*cos(v)+y*r*sin(v)+n*sqrt(1.-u)); }
  // textura miúda: facetas do foil amassado / grão do vinil
  vec3 micro(vec3 n,vec2 q,float dep){
    vec2 e=vec2(1.2,0); vec2 g=vec2(0);
    #define FO(p) (abs(vn((p)*.035+vn((p)*.02)*2.)-.5)*9.*.5+abs(vn((p)*.085+7.)-.5)*2.2)
    if(foil==1){ float k=.35+.65*exp(-dep/45.); g=vec2(FO(q+e.xy)-FO(q-e.xy),FO(q+e.yx)-FO(q-e.yx))/(2.*e.x)*k*.75; }
    else g=vec2(vn((q+e.xy)*.05)-vn((q-e.xy)*.05),vn((q+e.yx)*.05)-vn((q-e.yx)*.05))/(2.*e.x)*.35;
    return normalize(n-vec3(g,0)*max(n.z,.15)); }
  void main(){
    ivec2 px=ivec2(gl_FragCoord.xy); st=uint(px.x)*1973u+uint(px.y)*9277u+uint(frame)*26699u+1u; rnd(); rnd();
    vec2 uv=(vec2(px)+vec2(rnd(),rnd())*1.0)/ores; vec2 p2=view.xy+uv*view.zw; vec4 g=G_(p2);
    if(g.w<=0.){o=vec4(0);return;}
    vec3 p=vec3(p2,g.z+g.w-1000.), rd=vec3(0,0,-1), thr=vec3(1), L=vec3(0);
    for(int b=0;b<4;b++){
      vec4 q=texelFetch(Q,ivec2((p.xy-view.xy)/view.zw*gres),0);
      vec3 ng=nrm(g), n=micro(ng,q.xy,q.z); if(dot(n,-rd)<.02)n=normalize(n-rd*(.02-dot(n,-rd)+.02));
      float c=clamp(dot(n,-rd),0.,1.), fr=pow(1.-c,5.); vec3 d;
      if(foil==1){ float F=.055+.75*fr;
        if(rnd()<F){ d=reflect(rd,ggx(n,.08)); }
        else { d=reflect(rd,ggx(n,.125)); float v=smoothstep(.30,.70,vn(p.xy*.0045+3.)); // tinta azul -> violeta
          vec3 tint=mix(vec3(.055,.10,1.),vec3(.22,.045,.80),v); thr*=mix(tint,vec3(.42,.36,1.),fr); } }
      else { float F=.04+.96*fr*.6; if(rnd()<F) d=reflect(rd,ggx(n,.42)); else { d=cosd(normalize(n+ng*.3)); thr*=vec3(.80,.79,.845); } }
      if(dot(d,ng)<0.)d=reflect(d,ng);
      vec3 hp; vec4 hg;
      if(march(p+ng*.8,d,hp,hg)){ p=hp; g=hg; rd=d; continue; }
      // luzes a distância finita: a posição desloca o que cada ponto vê
      vec3 c0=vec3(view.xy+view.zw*.5,0), r=vec3(p.xy-c0.xy,p.z); r.x=520.*sin(p.x*.0034+.6); r.y=p.y>view.y+805.&&view.w>1000.?p.y-1194.:p.y-view.y-416.; // cada linha da palavra recebe a mesma luz
      vec3 w=normalize(d*1500.+r); w.y=-w.y; vec3 e=env(w);
      if(foil==0)e*=mix(1.10,.66,smoothstep(-300.,400.,r.y));
      L+=thr*e; break; }
    o=vec4(min(L,vec3(30.)),1); }`);
  const TONE = program(FULL, `#version 300 es
  precision highp float; precision highp sampler2D; uniform sampler2D A,G; uniform int foil; out vec4 o;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(A,c,0); float n=a.a; vec4 t=a;
    if(foil==0&&n>.5){ // vinil: suaviza o ruído do path tracing sem atravessar pregas nem a borda
      vec2 k=vec2(textureSize(G,0))/vec2(textureSize(A,0)); vec4 g0=texelFetch(G,ivec2((vec2(c)+.5)*k),0); t=vec4(0);
      for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){ ivec2 q=c+ivec2(i,j); vec4 s=texelFetch(A,q,0), g=texelFetch(G,ivec2((vec2(q)+.5)*k),0); vec2 dn=g.xy-g0.xy;
        t+=s*exp(-float(i*i+j*j)/7.-dot(dn,dn)/.006)*(g.w==g0.w?1.:0.); } if(t.a<=0.)t=a; }
    if(t.a<.5){o=vec4(0);return;} vec3 x=t.rgb/t.a;
    if(foil==1){ x*=1.0; float l=max(x.r,max(x.g,x.b)); x+=vec3(.13,.18,0.)*max(0.,l-1.6); x=1.-exp(-x*1.7); }
    else { x*=.84; x=x*(1.+x*.16)/(1.+x*.62); }
    x=mix(12.92*x,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x));
    o=vec4(clamp(x+(h(vec2(c))-.5)/255.,0.,1.),0); }`);

  // desenha uma palavra inteira e devolve RGBA em base64
  window.render = async ({ letters, view, width, mat, foil, spp, ss }) => {
    const t0 = performance.now(); const info = [];
    const sim = letters.map((l, i) => inflate(l.d, `${foil}-${l.ch}`, { ...mat, gap: l.ch === 'S', dilate: mat.dilate - (l.ch === 'S' ? 9 : 0) }, 11 + l.ch.charCodeAt(0) * 7));
    gl.finish(); const t1 = performance.now();
    const w = width, h = Math.round(width * view[3] / view[2]), gw = Math.min(8192, w * ss), gh = Math.round(gw * view[3] / view[2]);
    const G = texture(gw, gh), Q = texture(gw, gh), gf = target(G, Q); const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, gw, gh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.viewport(0, 0, gw, gh); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(GBUF.p);
    gl.uniform4f(GBUF.u('view'), ...view);
    letters.forEach((l, i) => { const s = sim[i], n = l.d.match(/-?[\d.]+/g).map(Number); const sg = flatten(l.d); const mx = Math.min(...sg.map((q) => q[0])), my = Math.min(...sg.map((q) => q[1]));
      bind(GBUF, 'X', 0, s.X); bind(GBUF, 'R', 1, s.R); gl.uniform1i(GBUF.u('W'), s.W); gl.uniform3f(GBUF.u('off'), mx - s.bx, my - s.by, i % 2 ? 16 : -16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ib); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0); info.push([l.ch, s.W, s.H, +s.zmax.toFixed(1), s.bad]); });
    gl.disable(gl.DEPTH_TEST);
    const acc = texture(w, h), af = target(acc); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
    gl.useProgram(TRACE.p); bind(TRACE, 'G', 0, G); bind(TRACE, 'Q', 1, Q); gl.uniform4f(TRACE.u('view'), ...view); gl.uniform2f(TRACE.u('gres'), gw, gh); gl.uniform2f(TRACE.u('ores'), w, h); gl.uniform1i(TRACE.u('foil'), foil);
    // em ladrilhos, para o driver não achar que a GPU travou
    for (let f = 0; f < spp; f++) { gl.uniform1i(TRACE.u('frame'), f); for (let x = 0; x < w; x += 700) { gl.scissor(x, 0, 700, h); gl.drawArrays(gl.TRIANGLES, 0, 3); } if (f % 4 === 3) { gl.finish(); await new Promise((r) => setTimeout(r)); } }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    const cov = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, cov);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); const tf = target(t);
    gl.useProgram(TONE.p); bind(TONE, 'A', 0, acc); bind(TONE, 'G', 1, G); gl.uniform1i(TONE.u('foil'), foil); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let k = 0; k < w * h; k++) px[k * 4 + 3] = Math.round(255 * cov[k * 4 + 3] / spp);
    for (const x of [G, Q, acc, t]) gl.deleteTexture(x); for (const x of [gf, af, tf]) gl.deleteFramebuffer(x); gl.deleteRenderbuffer(rb);
    let s = ''; for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
    const err = gl.getError();
    return { w, h, data: btoa(s), info, err, sim: Math.round(t1 - t0), trace: Math.round(performance.now() - t1) };
  };
}

// ---------------------------------------------------------------------------------------------
// Materiais (unidades do viewBox)
// ---------------------------------------------------------------------------------------------
const MATERIAL = {
  vinyl: { grid: 2.5, dilate: 30, round: 7, rim: 7, rimPucker: .8, along: 1.0, across: 1.30, pucker: .30, puckerLen: 48, crumple: .012, press: .0008, kc: .7, kb: .018, zk: .03, ek: .006, steps: 6000, smooth: 1 },
  foil: { grid: 2.5, dilate: 27, round: 6, rim: 7, rimPucker: .45, along: 1.0, across: 1.27, pucker: .26, puckerLen: 70, crumple: .13, press: .0007, kc: .8, kb: .015, zk: .05, ek: .03, steps: 6000, smooth: 1 },
};

// busca binária pela maior qualidade que cabe no teto; roda em paralelo com a GPU
async function encode(raw, input, file, w, h, limit) {
  const small = await sharp(raw, input).resize(w, h, { fit: 'fill' }).png({ compressionLevel: 1 }).toBuffer();
  const at = (quality) => sharp(small).webp({ quality, alphaQuality: 90, effort: 5, smartSubsample: true }).toBuffer();
  let lo = 50, hi = 90, q = 90, best = await at(90);
  if (best.length > limit) {
    q = lo; best = await at(lo);
    while (hi - lo > 1) { const mid = (lo + hi) >> 1, b = await at(mid); if (b.length <= limit) { lo = q = mid; best = b; } else hi = mid; }
  }
  if (best.length > limit) process.exitCode = 1;
  writeFileSync(path.join(out, file), best);
  console.log(' ', file, `${w}x${h}`, `q${q}`, `${(best.length / 1024).toFixed(0)} KB`, best.length > limit ? 'ACIMA DO TETO' : '');
}

const encodes = [];
const clock = Date.now();
const browser = await chromium.launch({ channel: process.env.BALLOON_BROWSER ?? 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
try {
  const page = await browser.newPage(); page.on('console', (m) => console.log('[página]', m.text()));
  await page.evaluate(pageMain); console.log(`${((Date.now() - clock) / 1000).toFixed(0)} s shaders prontos`);
  for (const layout of Object.keys(SIZES)) for (const material of Object.keys(MATERIAL)) {
    const name = `${layout}-${material}`; if (only && !only.split(',').includes(name)) continue;
    const mark = wordmark[layout]; let letters = mark.letters, view = mark.viewBox, width = SIZES[layout].l;
    if (oneLetter) { letters = letters.filter((l) => l.ch === oneLetter); const n = letters[0].d.match(/-?[\d.]+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0); const x = Math.min(...xs) - 60; view = [x, 0, Math.max(...xs) + 60 - x, 832]; width = Math.round(view[2] * 1.5); }
    const r = await page.evaluate((o) => window.render(o), { letters, view, width, mat: MATERIAL[material], foil: material === 'foil' ? 1 : 0, spp: +(arg('spp') ?? 192), ss: 2 });
    console.log(`${((Date.now() - clock) / 1000).toFixed(0)} s`, name, `simulação ${r.sim} ms, luz ${r.trace} ms`, JSON.stringify(r.info), r.err || '');
    const raw = Buffer.from(r.data, 'base64'), input = { raw: { width: r.w, height: r.h, channels: 4 } };
    if (preview) { mkdirSync(preview, { recursive: true }); await sharp(raw, input).flatten({ background: '#000' }).png().toFile(path.join(preview, `${name}${oneLetter ?? ''}-preto.png`)); }
    if (oneLetter) continue;
    mkdirSync(out, { recursive: true });
    for (const [suffix, w] of Object.entries(SIZES[layout])) encodes.push(encode(raw, input, `${name}-${suffix}.webp`, w, Math.round(w * view[3] / view[2]), LIMIT[suffix]));
  }
} finally {
  // o Edge às vezes demora minutos para fechar; ao sair, o playwright encerra o processo dele
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 4000))]);
}
await Promise.all(encodes);
process.exit(process.exitCode ?? 0);
