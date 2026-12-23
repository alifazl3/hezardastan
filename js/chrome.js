// Liquid chrome in the browser. Flat shapes are inflated like balloons on the graphics card (a Poisson surface, solved
// from coarse to fine), then polished: their skin reflects a forest at dawn that turns with the pointer.
import { rests, tired } from './rest.js';
const V = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; `;
const STEP = HEAD + `out vec4 o; uniform sampler2D uU, uM; uniform vec2 uPx; uniform float uH, uLod;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); ivec2 m = textureSize(uU, 0) - 1; float s = texelFetch(uU, clamp(p + ivec2(1, 0), ivec2(0), m), 0).r + texelFetch(uU, clamp(p - ivec2(1, 0), ivec2(0), m), 0).r + texelFetch(uU, clamp(p + ivec2(0, 1), ivec2(0), m), 0).r + texelFetch(uU, clamp(p - ivec2(0, 1), ivec2(0), m), 0).r;
  o = vec4((s * .25 + .25 * uH * uH) * textureLod(uM, v, uLod).r); }`;
const RAISE = HEAD + `out vec4 o; uniform sampler2D uU, uM; uniform float uLod;
void main(){ vec2 s = vec2(textureSize(uU, 0)), q = v * s - .5; ivec2 i = ivec2(floor(q)), m = ivec2(s) - 1; vec2 f = fract(q);
  #define T(x, y) texelFetch(uU, clamp(i + ivec2(x, y), ivec2(0), m), 0).r
  o = vec4(mix(mix(T(0, 0), T(1, 0), f.x), mix(T(0, 1), T(1, 1), f.x), f.y) * textureLod(uM, v, uLod).r); }`;
const SKIN = HEAD + `out vec4 o; uniform sampler2D uU, uM, uOver; uniform float uSize, uRelief, uSoft;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(uU, 0) - 1; vec2 g = vec2(0.); float c = 0.;
  for(int y = -4; y <= 4; y++) for(int x = -4; x <= 4; x++){ float u = texelFetch(uU, clamp(p + ivec2(x, y), ivec2(0), m), 0).r, w = exp(-float(x * x + y * y) / uSoft); g += vec2(float(x), float(y)) * w * u; c += w * float(x * x); }
  g /= c; float u = max(texelFetch(uU, p, 0).r, 1e-7); vec2 n = -g * uSize / (2. * sqrt(u)) * uRelief; n /= sqrt(dot(n, n) + 1.);
  float shade = 0.; vec2 e = vec2(-3., 9.) / 1000.; for(int k = 0; k < 4; k++) shade += textureLod(uOver, v + e * (1. + float(k) * .45), 2.5 + float(k) * .9).r * .25;
  o = vec4(n, shade * (1. - textureLod(uOver, v, 0.).r), textureLod(uM, v, 0.).r); }`;
const SHINE = HEAD + `out vec4 o; uniform sampler2D uSkin; uniform vec3 T[10]; uniform vec2 uTurn; uniform float uFilm;
#define PI 3.14159265
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float vn(float x, float s){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i + s * 57.31), h(i + 1. + s * 57.31), f); }
float lamp(float az, float d, float azc, float elc, float sa, float se, float soft){ float a = abs(atan(sin(az - radians(azc)), cos(az - radians(azc)))) / radians(sa), b = abs(d - elc) / se; return (1. - smoothstep(1. - soft, 1. + soft, a)) * (1. - smoothstep(1. - soft, 1. + soft, b)); }
// T: 0 glow, 1 mist, 2 sky, 3 canopy, 4 trunk, 5 moss, 6 leaf, 7 rim, 8 lamp, 9 rose
vec3 forest(vec3 r){
  float el = asin(clamp(r.y, -1., 1.)), az = atan(r.x, r.z), d = degrees(el);
  vec3 s = mix(T[0], T[1], smoothstep(3., 26., d)); s = mix(s, T[2], smoothstep(22., 52., d)); s = mix(s, T[3], smoothstep(50., 84., d));
  for(int n = 0; n < 3; n++){ float f = float(n), count = n == 0 ? 13. : n == 1 ? 8. : 5., wide = n == 0 ? .22 : n == 1 ? .24 : .20, dark = n == 0 ? .34 : n == 1 ? .8 : 1., top = n == 0 ? 60. : n == 1 ? 76. : 88., seed = n == 0 ? 3. : n == 1 ? 11. : 23.;
    float x = az * count / PI + 1.7 * f + .30 * sin(el * (1.5 + f) + seed), c = floor(x), j = vn(c * 3.71, seed) - .5, w = wide * (.35 + .65 * vn(c * 1.93, seed + 5.)) * (1.05 - .45 * clamp(d / 70., 0., 1.));
    float t = smoothstep(-w, -w * .6, -abs(fract(x) - .5 - j * .55)); t *= smoothstep(-4., 1., d) * (1. - smoothstep(top - 26., top, d)) * step(.25, vn(c * 7.13, seed + 9.)) * (1. - smoothstep(1.9, 2.5, abs(az))); s = mix(s, T[4], t * dark); }
  vec3 g = mix(T[4], T[5], smoothstep(6., 34., -d)); g = mix(g, T[6], smoothstep(30., 66., -d)); g = mix(g, T[7], smoothstep(62., 88., -d));
  float fern = .5 + .5 * sin(az * 21. + 2.2 * sin(d / 7.)) * sin(d / 3.1 + az * 5.); g *= 1. - .22 * fern * smoothstep(8., 20., -d) * (1. - smoothstep(55., 75., -d));
  vec3 c = mix(g, s, smoothstep(-1.6, 1.6, d));
  c = mix(c, T[8], .96 * lamp(az, d, -52., 46., 34., 17., .18)); c = mix(c, T[8], .85 * lamp(az, d, 64., 30., 9., 34., .18)); c = mix(c, T[9], .85 * lamp(az, d, 74., -34., 34., 15., .7)); c = mix(c, T[8], .5 * lamp(az, d, 180., 8., 50., 9., .6));
  return c; }
void main(){ vec4 k = texture(uSkin, v); if(k.a < .003) discard; vec3 n = vec3(k.xy, sqrt(max(1. - dot(k.xy, k.xy), 1e-4))); vec3 r = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.);
  float ca = cos(uTurn.x), sa = sin(uTurn.x), cb = cos(uTurn.y), sb = sin(uTurn.y); r = vec3(ca * r.x + sa * r.z, r.y, -sa * r.x + ca * r.z); r = vec3(r.x, cb * r.y + sb * r.z, -sb * r.y + cb * r.z);
  vec3 c = forest(r); float f = pow(1. - n.z, 3.); c *= .80 + .20 * n.z + .55 * f; float ph = n.z * 7.5 + n.y * 1.8 + n.x * 1.1 + uTurn.x * 2.; c *= 1. - uFilm + 2. * uFilm * (.5 + .5 * cos(ph + vec3(0., 2.1, 4.2)));
  c *= 1. - .62 * clamp(k.z * 1.5, 0., 1.); c = c * (1. + c / 6.) / (1. + c * .55); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); o = vec4(c * k.a, k.a); }`;
const GLINT = HEAD + `out vec4 o; uniform vec4 uG; uniform vec2 uRes; uniform float uOn; void main(){ vec2 p = (vec2(v.x, 1. - v.y) * uRes - uG.xy) / uG.z; float c = cos(uG.w), s = sin(uG.w); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); float d = 1. - pow(abs(p.x), .5) - pow(abs(p.y), .5), g = pow(clamp(d, 0., 1.), 1.2) * uOn; o = vec4(g); }`;

const L = (hex, k = 1) => [1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) * k);
export const TONES = {
  chrome: [L('#fbfff4', 1.25), L('#d9f3e2'), L('#7fc7ac'), L('#12382a'), L('#04120c'), L('#0f4431'), L('#4fae7c'), L('#eafff2', 1.15), L('#ffffff', 1.55), L('#ff5fa3', 1.05)],
  deep: [L('#cdeee0'), L('#8fcbb5'), L('#2f7a62'), L('#0a2a1f'), L('#04120c'), L('#0b3a29'), L('#2b8a5f'), L('#eafff2', 1.15), L('#ffffff', 1.55), L('#ff5fa3', 1.05)],
  leaf: [L('#fbffe9', 1.2), L('#e2f7a8'), L('#a9dc55'), L('#1c4a1d'), L('#071a08'), L('#2b6b22'), L('#a6e34b'), L('#f4ffcf', 1.1), L('#ffffff', 1.6), L('#ff4f97')],
  rose: [L('#fff4f8', 1.25), L('#ffd3e4'), L('#ff86b6'), L('#7a1440'), L('#2b0416'), L('#8c1148'), L('#ff5d9e'), L('#ffe3ee', 1.1), L('#ffffff', 1.6), L('#ffd76a')],
  ink: [L('#d9fff0'), L('#4a7d6b'), L('#123a2c'), L('#04120c'), L('#010503'), L('#04120c'), L('#0f3a26'), L('#5fae8a'), L('#ffffff', 1.7), L('#ff4f97')],
};

export class Chrome {
  // parts: [{ d: path in view coordinates | image: HTMLImageElement with the shape in white, tone, relief }]
  constructor(canvas, { parts, view, glints = [], sway = [.34, .16], maxScale = 2, flip = false, onready, onfail }) {
    Object.assign(this, { canvas, parts, view, glints, sway, maxScale, flip, onready }); canvas.addEventListener('webglcontextlost', () => { this.dead = true; onfail?.(); }); this.turn = [0, 0]; this.turnTo = [0, 0]; this.still = matchMedia('(prefers-reduced-motion: reduce)');
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: canvas.dataset.shot === '1' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) { this.dead = true; return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const make = (src, names) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, src]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return { p, ...Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) }; };
    this.step = make(STEP, ['uU', 'uM', 'uH', 'uLod']); this.raise = make(RAISE, ['uU', 'uM', 'uLod']); this.skin = make(SKIN, ['uU', 'uM', 'uOver', 'uSize', 'uRelief', 'uSoft']); this.shine = make(SHINE, ['uSkin', 'T', 'uTurn', 'uFilm']); this.glint = make(GLINT, ['uG', 'uRes', 'uOn']);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.visible = true; this.build();
    new IntersectionObserver((es) => { this.visible = es.at(-1).isIntersecting; this.wake(); }).observe(canvas); rests(this); addEventListener('visibilitychange', () => this.wake());
    let w = canvas.clientWidth; new ResizeObserver(() => { if (Math.abs(canvas.clientWidth - w) > 24) { w = canvas.clientWidth; clearTimeout(this.later); this.later = setTimeout(() => { if (!this.dead) this.build(); }, 180); } }).observe(canvas);
    this.t0 = performance.now(); this.wake();
  }
  tex(w, h, internal, format, type, data = null, filter = this.gl.NEAREST) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  target(w, h, internal, type, filter) { const gl = this.gl, t = this.tex(w, h, internal, internal === gl.R32F ? gl.RED : gl.RGBA, type, null, filter), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  pass(target, bind) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target?.f ?? null); gl.viewport(0, 0, target?.w ?? this.canvas.width, target?.h ?? this.canvas.height); bind?.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  mask(draw, w, h) { const gl = this.gl, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: false }); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; if (this.flip) { x.translate(w, 0); x.scale(-1, 1); } draw(x);
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  // Thousands of small steps, a portion per frame: in one go they hold the graphics card, and with it the whole page, for seconds. Until then the still picture shows, or the bird in its old size.
  async build() {
    const me = this.job = {}, gl = this.gl, c = this.canvas, [vx, vy, vw, vh] = this.view, s = Math.max(1.7, Math.min(devicePixelRatio || 1, this.maxScale)), w = Math.max(32, Math.min(1700, Math.round(c.clientWidth * s))), h = Math.round(w * vh / vw), size = Math.max(w, h), k = w / vw, free = (list) => list.forEach((t) => { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); });
    const paint = (part) => (x) => { x.save(); if (part.image) x.drawImage(part.image, 0, 0, w, h); else { x.scale(k, k); x.translate(-vx, -vy); for (const d of [part.d].flat()) x.fill(new Path2D(d), 'evenodd'); } x.restore(); };
    gl.disable(gl.BLEND); const sizes = []; for (let a = w, b = h, l = 0; ; a = Math.max(1, a >> 1), b = Math.max(1, b >> 1), l++) { sizes.push([a, b, l]); if (Math.min(a, b) < 26) break; }
    const pair = sizes.map(([a, b]) => [this.target(a, b, gl.R32F, gl.FLOAT, gl.NEAREST), this.target(a, b, gl.R32F, gl.FLOAT, gl.NEAREST)]), skins = []; let portion = 16, left = portion, go = true;
    const rest = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); let frames = 0; gl.flush(); do { await new Promise(requestAnimationFrame); frames++; } while (!this.dead && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED); gl.deleteSync(f); portion = frames > 1 ? Math.max(8, portion >> 1) : Math.min(120, portion + 8); left = portion; gl.useProgram(this.step.p); return !this.dead && this.job === me; };
    for (const [i, part] of this.parts.entries()) {
      const m = this.mask(paint(part), w, h), over = this.mask((x) => this.parts.slice(i + 1).forEach((q) => paint(q)(x)), w, h); let u = null;
      for (let l = sizes.length - 1; l >= 0 && go; l--) { let [a, b] = pair[l];
        if (u) { gl.useProgram(this.raise.p); gl.uniform1i(this.raise.uU, 0); gl.uniform1i(this.raise.uM, 1); gl.uniform1f(this.raise.uLod, l); this.pass(a, [u.t, m]); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        gl.useProgram(this.step.p); gl.uniform1i(this.step.uU, 0); gl.uniform1i(this.step.uM, 1); gl.uniform1f(this.step.uH, 2 ** l / size); gl.uniform1f(this.step.uLod, l);
        const rounds = l === sizes.length - 1 ? 260 : l > 2 ? 110 : l > 0 ? 70 : 36; for (let n = 0; n < rounds && go; n++) { this.pass(b, [a.t, m]); [a, b] = [b, a]; if (--left < 1) go = await rest(); } u = a; }
      if (go) { const skin = this.target(w, h, gl.RGBA16F, gl.HALF_FLOAT, gl.LINEAR); gl.useProgram(this.skin.p); gl.uniform1i(this.skin.uU, 0); gl.uniform1i(this.skin.uM, 1); gl.uniform1i(this.skin.uOver, 2); gl.uniform1f(this.skin.uSize, size); gl.uniform1f(this.skin.uSoft, Math.max(1.6, 5.2 * (size / 1240) ** 2)); gl.uniform1f(this.skin.uRelief, part.relief ?? 1.3); this.pass(skin, [u.t, m, over]); skin.tone = TONES[part.tone ?? 'chrome'].flat(); skins.push(skin); }
      gl.deleteTexture(m); gl.deleteTexture(over); if (!go) return free([...pair.flat(), ...skins]); }
    free(pair.flat()); free(this.skins ?? []); c.width = w; c.height = h; this.skins = skins; this.scale = k; this.dirty = true; if (this.t0) this.draw(this.still.matches ? 0 : (performance.now() - this.t0) / 1000); this.wake();
  }
  // x, y from -1 to 1: where the pointer is, seen from the middle of the mark
  look(x, y) { this.turnTo = [x * this.sway[0], y * this.sway[1]]; this.wake(); }
  wake() { if (this.dead || this.running || !this.skins || !this.visible || document.hidden) return; this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.frame(t)); }
  frame(now) {
    if (this.dead) return; const calm = this.still.matches, dt = Math.max(0, Math.min(.1, (now - this.last) / 1000)); this.last = now; const e = calm ? 1 : 1 - Math.exp(-dt * 3.2); this.turn = this.turn.map((v, i) => v + (this.turnTo[i] - v) * e); const turning = this.turn.some((v, i) => Math.abs(v - this.turnTo[i]) > .004); if (calm || turning || this.dirty || now - (this.drawn ?? 0) > 45) { this.drawn = now; this.dirty = false; this.draw(calm ? 0 : (now - this.t0) / 1000); this.onready?.(); this.onready = null; }
    if (calm || !this.visible || document.hidden || (!turning && tired())) { this.running = false; return; } requestAnimationFrame((t) => this.frame(t));
  }
  draw(t = 0) {
    const gl = this.gl; if (!this.skins) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.shine.p); gl.uniform1i(this.shine.uSkin, 0); gl.uniform2f(this.shine.uTurn, this.turn[0] + .10 * Math.sin(t * .31), this.turn[1] + .035 * Math.sin(t * .23)); gl.uniform1f(this.shine.uFilm, .10);
    for (const s of this.skins) { gl.uniform3fv(this.shine.T, s.tone); this.pass(null, [s.t]); }
    gl.useProgram(this.glint.p); const [vx, vy] = this.view, k = this.scale; this.glints.forEach(([x, y, r, w], i) => { const X = (x - vx) * k; gl.uniform4f(this.glint.uG, this.flip ? this.canvas.width - X : X, (y - vy) * k, r * k * (.86 + .2 * Math.sin(t * .8 + i * 2)), w + .1 * Math.sin(t * .4 + i)); gl.uniform2f(this.glint.uRes, this.canvas.width, this.canvas.height); gl.uniform1f(this.glint.uOn, .8 + .2 * Math.sin(t * 1.1 + i * 2.4)); this.pass(null); }); gl.disable(gl.BLEND);
  }
}
