// One forest lake at different times of day. Every cypress on the shore stands for something: a slice of a recording,
// an experiment, or a plan that waits for water. One fragment shader, no pictures. Colours come from PALETTES.
import { rests, tired } from './rest.js';
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uTime, uProg, uLevel, uShore, uN, uTall, uCalm, uHot, uFade, uRays, uMist, uMoon, uWide, uSlim, uBare; uniform vec2 uMouse, uSun; uniform vec3 P[16]; uniform sampler2D uTrees;
// P: 0 zenith, 1 middle, 2 horizon, 3 glow, 4 rays, 5 hill, 6 far trunks x, 7 near trunks x, 8 nearest trunks, 9 leaves, 10 mist, 11 tree in shade, 12 tree in light, 13 water, 14 water x, 15 rim
float W;
float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }

// tall trunks of a Caspian wood, standing in the mist far behind the shore
float trunks(vec2 p, float cells, float seed, float wide, float px){
  float x = p.x * cells + seed * 7.3, best = 0.;
  for(int k = -1; k <= 1; k++){
    float c = floor(x) + float(k), r = h11(c + seed * 31.7), r2 = h11(c * 1.7 + seed * 11.1); if(r2 < .22) continue;
    float lean = (h11(c * 2.3 + seed) - .5) * .22, mid = c + .5 + (r - .5) * .7 + lean * p.y + .05 * sin(p.y * 5. + r * 20.);
    float w = wide * (.45 + .9 * r2) * (1. + .5 * exp(-p.y * 14.)) * (1. - .28 * p.y); best = max(best, smoothstep(px * cells, -px * cells, abs(x - mid) - w)); }
  return best; }
// leaves hanging into the picture from above: every one a small blade with its own angle, none of them cut
float bough(vec2 c, float s){ return c.y + (vn(c * vec2(2.1, 2.4) + s * 3.) * .66 + vn(c * vec2(5.2, 5.8) + s * 7.) * .34 - .5) * .56 + .20 * pow(abs(c.x / W - .5) * 2., 1.6) - .11; }
vec2 leaves(vec2 p, float z, float s){
  vec2 g = p * z + s * 13.7, id = floor(g); float hit = 0., tone = 0.;
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){
    vec2 n = id + vec2(i, j); float r = h21(n + s), r2 = h21(n * 1.7 + s + 3.1); vec2 c = n + .5 + (vec2(r, r2) - .5) * .95; if(bough((c - s * 13.7) / z, s) + (r2 - .5) * .16 < .90 + s * .012 + uBare) continue;
    float a = -1.05 + (r - .5) * 2.3 + .10 * sin(uTime * (.5 + r) + n.x); vec2 q = g - c; q = vec2(cos(a) * q.x + sin(a) * q.y, -sin(a) * q.x + cos(a) * q.y); q.y = abs(q.y);
    float l = .50 + .30 * r2, w = l * .30, R = (l * l + w * w) / (2. * w), m = smoothstep(.05, -.05, length(vec2(q.x, q.y + R - w)) - R); if(m > hit){ hit = m; tone = r; } }
  return vec2(hit, tone); }
vec3 kind(float n){ float k = n > 4.5 ? n - 4. : n; return mix(vec3(.10, .26, .26), k < 1.5 ? vec3(.115, .56, .20) : k < 2.5 ? vec3(.80, .10, .28) : k < 3.5 ? vec3(.40, .66, .62) : vec3(.62, .55, .13), n > 4.5 ? .38 : 1.); }      // 1 grew, 2 failed, 3 measured, 4 half and half; +4: its height is not known

vec3 world(vec2 p, float px){                                     // p.x 0..W, p.y above the shore 0..1
  float t = uTime; vec2 toSun = vec2(p.x - W * uSun.x, p.y - uSun.y); float y = clamp(p.y / .92, 0., 1.);
  vec3 sky = mix(P[2], P[1], smoothstep(0., .36, y)); sky = mix(sky, P[0], smoothstep(.22, .98, y));
  float glow = exp(-dot(toSun * vec2(1., 1.45), toSun * vec2(1., 1.45)) * 3.4); sky += glow * P[3];
  if(uMoon > 0.){ float d = length(toSun); vec2 m = toSun / .058; float face = .86 + .16 * fbm(m * 1.7 + 3.) - .12 * smoothstep(.45, .7, fbm(m * 1.1 + 9.)); sky = mix(sky, vec3(.86, .97, .92) * face, smoothstep(.058 + px, .058 - px, d) * uMoon); sky += vec3(.30, .58, .54) * (.055 / (d + .05)) * .10 * uMoon;
    vec2 g = p * 46., id = floor(g); float r = h21(id + 2.); vec2 c = (vec2(h21(id), h21(id + 7.)) - .5) * .8; vec2 e = abs(fract(g) - .5 - c); float tw = .55 + .45 * sin(t * (.6 + r * 2.) + r * 40.); sky += step(.86, r) * tw * pow(1. / (1. + 60. * (e.x + e.y) + 900. * e.x * e.y), 2.) * smoothstep(.16, .5, p.y) * uMoon * vec3(.8, 1., .95) * 1.3; }
  float ridge = .115 + .075 * fbm(vec2(p.x * 1.15 + 3., 1.)); sky = mix(sky, mix(sky, P[5], .55), smoothstep(px * 1.5, -px * 1.5, p.y - ridge));
  vec3 col = sky; vec2 mo = (uMouse - .5) * vec2(.05, .02);
  col *= mix(vec3(1.), P[6], trunks(p + vec2(mo.x * .25, 0.), 15., 3., .085, px * 1.6) * smoothstep(0., .24, p.y)); col *= mix(vec3(1.), P[7], trunks(p + vec2(mo.x * .55, 0.), 8., 9., .075, px * 1.2) * smoothstep(.01, .30, p.y));
  float ang = atan(toSun.x, toSun.y + .16), rays = fbm(vec2(ang * 7. + t * .010, 2.)) * fbm(vec2(ang * 19. - t * .016, 7.)); col += rays * exp(-length(toSun) * 1.25) * P[4] * uRays * smoothstep(-.02, .25, p.y);
  float cx = smoothstep(.16, .60, abs(p.x / W - .47)); col = mix(col, P[8] * (1. + .5 * vn(p * vec2(150., 9.))), trunks(p + vec2(mo.x, 0.), 3.1, 21., .058, px) * cx * smoothstep(0., .36, p.y) * .9);
  if(p.y > .42) for(int k = 0; k < 3; k++){ float f = float(k); vec2 lf = leaves(p, mix(46., 25., f * .5), f + 1.); lf.x *= 1. - uMoon * (1. - smoothstep(.060, .070, length(toSun))); vec3 g = P[9] * mix(1.55, .62, f * .5) * (.55 + .9 * lf.y); g += glow * (1. - f * .4) * lf.y * P[3] * .5; col = mix(col, g, lf.x * mix(.72, .97, f * .5)); }
  float m = fbm(vec2(p.x * 1.5 - t * .013, p.y * 5.2 + t * .004)), m2 = fbm(vec2(p.x * 3.1 + t * .019, p.y * 8.5)), mist = smoothstep(.30, .80, m) * exp(-p.y * 5.2) * .95 + smoothstep(.35, .85, m2) * exp(-p.y * 15.) * .8; col = mix(col, P[10], clamp(mist * uMist, 0., .92));

  // the cypresses, read from right to left
  float s = (1. - p.x / W - (1. - uWide) * .5) / uWide * uN, i0 = floor(s), hit = 0.; vec3 tc = col;
  for(int k = -1; k <= 1; k++){
    float i = i0 + float(k); if(i < 0. || i >= uN) continue;
    vec4 d4 = texture(uTrees, vec2((i + .5) / uN, .5)); float amp = d4.r, sort = floor(d4.g * 255. + .5), r = h11(i + 3.), cell = W * uWide / uN; if(amp < .004) continue;
    float tall = uTall * amp * (.94 + .12 * r) * (1. + .05 * d4.b), w = min(cell * .50, tall * uSlim) * (.84 + .3 * h11(i * 3.7)), ty = p.y / tall; if(ty > 1.06) continue;
    float sway = sin(t * .9 + i * .45) * .0016 * ty * ty * (1. + 3. * uLevel), mid = W * (1. - (1. - uWide) * .5 - uWide * (i + .5) / uN) + sway;
    float u = clamp(ty, 0., 1.), prof = pow(u + .015, .34) * pow(max(1. - u, 0.), .72) * 1.62; prof = mix(prof, .16, smoothstep(.055, .0, u));     // flame shape on a short stem
    float rough = (vn(vec2((p.x - mid) / w * 2.4 + i * 9., p.y * 210.)) - .5) * .30 * smoothstep(.05, .2, u), a2 = smoothstep(px, -px, (abs(p.x - mid) / w - prof * (1. + rough)) * w) * step(ty, 1.03); if(a2 <= hit) continue; hit = a2;
    float side = clamp((p.x - mid) / (w * prof + 1e-4), -1., 1.), lit = max(smoothstep(i - 1.2, i + .4, uProg * uN), d4.b), now = exp(-pow((uProg * uN - i - .3) / 1.5, 2.)) * step(0., uProg) + d4.b * .5;
    float fol = .55 + .75 * vn(vec2(p.x * 430., p.y * 150.)), rim = pow(clamp(-side * .5 * sign(mid - W * uSun.x) + .55, 0., 1.), 2.6); vec3 day = P[12]; if(sort > .5){ day = kind(sort); lit = .72 + .28 * d4.b; }
    vec3 g = mix(P[11], day, lit) * fol; g += rim * P[15] * (.40 + .6 * lit) * (sort > .5 ? day * 1.6 + .10 : vec3(1.)); g += now * (.25 + 1.1 * max(uLevel, d4.b)) * vec3(.61, 1., .17) * (sort > .5 ? day * 1.2 : vec3(1.)) * (.35 + .65 * fol) * .8;
    tc = mix(g, P[10], (.42 * exp(-ty * tall * 34.) + .035 * (1. - lit)) * min(uMist + .25, 1.)); }
  return mix(col, tc, hit); }

void main(){
  vec2 q = gl_FragCoord.xy / uRes.y; W = uRes.x / uRes.y; float px = 1. / uRes.y, t = uTime, span = 1. - uShore; vec2 p = vec2(q.x, q.y - uShore) / span; vec3 col; px /= span; W /= span;
  if(p.y >= 0.) col = world(p, px * .9);
  else {
    float d = -p.y, deep = d / (uShore / span), rip = (fbm(vec2(p.x * 9. - t * .05, d * 58. + t * .42)) - .47) * (.006 + .055 * d) + (vn(vec2(p.x * 42., d * 190. - t * 1.3)) - .5) * .004 * (.3 + deep);
    float sx = W * (1. - uProg), ring = sin((abs(p.x - sx) * .7 + d * 2.2) * 64. - t * 9.) * exp(-abs(p.x - sx) * 3.4 - d * 3.) * uLevel * step(0., uProg);
    vec2 r = vec2(p.x + rip * .55 + ring * .006, d * (1.06 + .10 * deep) + rip * .5 + ring * .004); col = world(vec2(r.x, max(r.y, .001)), px * (1.3 + 5. * deep)); col = mix(col * P[14], P[13], .14 + .44 * smoothstep(0., 1.1, deep));
    float gl = smoothstep(.60, .86, vn(vec2(p.x * 26. + t * .11, d * 230. - t * .8))) * exp(-d * 5.); col += gl * .10 * P[2] + max(ring, 0.) * .05 * vec3(.8, 1., .6) + exp(-d * 260.) * .10 * P[2];
    if(uMoon > 0.) col += uMoon * vec3(.5, .8, .74) * smoothstep(.52, .9, vn(vec2(p.x * 34., d * 260. - t * 1.6))) * exp(-pow((p.x - W * uSun.x) / (.03 + .16 * d), 2.)) * .55; }
  // fireflies, drawn as the four-point glints of the mark
  for(int i = 0; i < 13; i++){ float f = float(i), sp = .35 + .5 * h11(f * 9.1); vec2 c = vec2(W * h11(f * 3.3 + 1.) + .05 * sin(t * sp * .5 + f), .06 + .50 * h11(f * 5.7) + .03 * sin(t * sp + f * 2.)), e = abs(p - c); float tw = pow(.5 + .5 * sin(t * (.6 + h11(f)) + f * 4.), 3.), k = 1. / (1. + 9e3 * e.x * e.y * (1. + 40. * (e.x + e.y)) + 5e2 * (e.x + e.y));
    col += k * k * tw * (h11(f * 7.) > .72 ? vec3(1., .15, .40) : vec3(.75, 1., .48)) * 2.2 * step(0., p.y) * (1. - uCalm); }
  col = col * (1. + col * .10) / (1. + col * .36) * 1.24; col = pow(clamp(col, 0., 1.), vec3(1. / 2.2)); col = mix(col, pow(P[10], vec3(1. / 2.2)), 0.);
  o = vec4(col + (h21(gl_FragCoord.xy + fract(t)) - .5) / 190., 1.); }`;

const rgb = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2), hex = (...list) => list.flatMap(rgb);
//                       zenith     middle     horizon    glow       rays       hill       far x      near x     nearest    leaves     mist       tree shade tree light water      water x    rim
export const PALETTES = {
  mist:  { c: hex('#a9d3c8', '#cde8dc', '#eef7e8', '#5e7a52', '#6f8a66', '#9cc5b6', '#d6e6de', '#b2d0c4', '#7fae9e', '#4f9379', '#eef8f1', '#1c5a45', '#3d9a3f', '#8fc2b2', '#dcebe4', '#b9dcaa'), rays: .55, mist: 1, moon: 0, sun: [.36, .02] },
  sun:   { c: hex('#7fc4b6', '#bfe6d2', '#fff4cf', '#c9a45e', '#ffe9ad', '#9fcab2', '#d0e4d6', '#a4cab8', '#6ba38f', '#3f8c66', '#fbf9e4', '#1d5f45', '#55b02f', '#86c2ae', '#e2eedd', '#f0ffb4'), rays: 1.35, mist: .85, moon: 0, sun: [.36, .05] },
  night: { c: hex('#04141a', '#0a2f36', '#1f5558', '#12323a', '#1c4a4c', '#12383b', '#9fb8b8', '#7da0a0', '#03110f', '#0b2c27', '#4d8584', '#062019', '#4fae7c', '#06212a', '#bcd6d6', '#9fd6cf'), rays: .35, mist: .62, moon: 1, sun: [.30, .66] },
  noon:  { c: hex('#7fcfd0', '#b9ebdd', '#f6fbdc', '#7c8a4a', '#f3ffd0', '#8fcfa9', '#d5ecd9', '#a9d8b6', '#73b98f', '#3f9d4a', '#f3fbe6', '#2c7f3f', '#63bb2e', '#6cc4ae', '#dff2e4', '#f3ffb0'), rays: .9, mist: .6, moon: 0, sun: [.42, .10] },
};

export class Lake {
  // trees: heights 0..1 from right to left. count "fit": as many as the shore has room for (a recording is regrouped); a number: exactly these.
  constructor(canvas, { trees = [], kinds, time = 'mist', shore = .23, tall = .27, scale = 1.35, fit = true, wide = 1, slim = .16, sun, onfail } = {}) {
    this.canvas = canvas; this.fit = fit; this.sun = sun; this.maxScale = scale; this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.state = { shore, tall, wide, slim, prog: -1, level: 0, levelTo: 0, blend: 0, blendTo: 0, mouse: [.5, .5], mouseTo: [.5, .5] }; this.from = PALETTES[time]; this.to = PALETTES[time];
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: canvas.dataset.shot === '1' });
    if (!gl) { this.dead = true; onfail?.(); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = this.program = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['uRes', 'uTime', 'uProg', 'uLevel', 'uShore', 'uN', 'uTall', 'uCalm', 'uRays', 'uMist', 'uMoon', 'uWide', 'uSlim', 'uBare', 'uMouse', 'uSun', 'P', 'uTrees'].map((n) => [n, gl.getUniformLocation(p, n)]));
    this.texture = gl.createTexture(); this.visible = true; this.plant(trees, kinds); this.resize(); this.t0 = performance.now();
    new IntersectionObserver((es) => { this.visible = es.at(-1).isIntersecting; this.wake(); }).observe(canvas); rests(this);
    addEventListener('visibilitychange', () => this.wake()); this.still.addEventListener('change', () => this.wake()); new ResizeObserver(() => { this.resize(); this.wake(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', () => { this.dead = true; canvas.classList.remove('live'); onfail?.(); }); this.wake();
  }
  plant(trees, kinds) { this.trees = trees; this.kinds = kinds; this.now = this.fit ? null : [...trees]; this.hot ??= -1; this.sow(); }
  grow(trees) { this.trees = trees; this.moving = true; this.wake(); }                         // the same trees reach new heights, slowly
  sow() {
    const gl = this.gl, v = this.now ?? this.trees; if (!gl || !v?.length) return; const n = this.n = this.fit ? Math.max(24, Math.min(120, Math.round((this.canvas.clientWidth || 1200) / 15.5))) : v.length, d = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { let m = 0; if (this.fit) { const a = Math.floor(i * v.length / n), b = Math.max(a + 1, Math.floor((i + 1) * v.length / n)); for (let k = a; k < b; k++) m = Math.max(m, v[k]); m = .085 + .915 * m; } else m = v[i];
      d[i * 4] = Math.round(255 * Math.min(1, m)); d[i * 4 + 1] = this.kinds?.[i] ?? 0; d[i * 4 + 2] = i === this.hot ? 255 : 0; }
    gl.bindTexture(gl.TEXTURE_2D, this.texture); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  }
  touch(i) { if (this.hot === i) return; this.hot = i; this.sow(); this.wake(); }
  time(name, blend = 1) { this.to = PALETTES[name]; this.state.blendTo = blend; this.wake(); }
  resize() { const c = this.canvas, s = Math.min(devicePixelRatio || 1, this.maxScale) * (this.quality ?? 1), w = Math.max(2, Math.round(c.clientWidth * s)), h = Math.max(2, Math.round(c.clientHeight * s)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.gl?.viewport(0, 0, w, h); this.sow(); if (this.t0 && !this.dead) this.draw(this.still.matches ? 12 : (performance.now() - this.t0) / 1000 + 12, this.still.matches); } }
  set(values) { Object.assign(this.state, values); this.wake(); }
  wake() { if (this.dead || this.running || !this.visible) return; this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.frame(t)); }
  frame(now) {
    if (this.dead) return; const s = this.state, calm = this.still.matches, dt = Math.max(0, Math.min(.1, (now - this.last) / 1000)); this.last = now; const ease = (a, b, k) => a + (b - a) * (calm ? 1 : 1 - Math.exp(-dt * k));
    s.blend = ease(s.blend, s.blendTo, .9); s.level = ease(s.level, s.levelTo, 14); s.mouse = s.mouse.map((v, i) => ease(v, s.mouseTo[i], 2.5));
    if (this.now && (this.moving ?? true)) { let far = 0; this.now = this.now.map((v, i) => { const w = ease(v, this.trees[i], 2.2); far = Math.max(far, Math.abs(w - this.trees[i])); return w; }); this.moving = far > .002; this.sow(); }
    const lively = s.level > .02 || s.levelTo > 0 || this.moving || Math.abs(s.blend - s.blendTo) > .01; if (calm || lively || now - (this.drawn ?? 0) > (Math.abs(s.mouse[0] - s.mouseTo[0]) > .02 ? 30 : 45)) { this.drawn = now; this.draw(calm ? 12 : (now - this.t0) / 1000 + 12, calm); } this.canvas.classList.add('live');
    this.slow = (this.slow ?? 0) * .95 + (dt > .034 ? 1 : 0); if (this.slow > 9 && (this.quality ?? 1) > .45) { this.quality = (this.quality ?? 1) * .75; this.slow = 0; this.resize(); }      // a slow machine gets fewer pixels, not fewer frames
    if ((calm && !this.moving) || !this.visible || document.hidden || (!lively && tired())) { this.running = false; return; } requestAnimationFrame((t) => this.frame(t));
  }
  draw(time, calm = false) {
    const { gl, u, state: s, from: a, to: b } = this, k = s.blend, m = (x, y) => x + (y - x) * k; gl.useProgram(this.program); gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    for (const [n, v] of [['uTime', time], ['uProg', s.prog], ['uLevel', s.level], ['uShore', s.shore], ['uN', this.n], ['uTall', s.tall], ['uCalm', calm ? 1 : 0], ['uWide', s.wide], ['uSlim', s.slim], ['uBare', this.canvas.clientWidth <= 900 ? .055 : 0], ['uRays', m(a.rays, b.rays)], ['uMist', m(a.mist, b.mist)], ['uMoon', m(a.moon, b.moon)]]) gl.uniform1f(u[n], v);
    gl.uniform3fv(u.P, a.c.map((v, i) => m(v, b.c[i]))); gl.uniform2f(u.uSun, ...(this.sun ?? [m(a.sun[0], b.sun[0]), m(a.sun[1], b.sun[1])])); gl.uniform2f(u.uMouse, ...s.mouse); gl.bindTexture(gl.TEXTURE_2D, this.texture); gl.uniform1i(u.uTrees, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
