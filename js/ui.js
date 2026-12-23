// What all pages share: one player, words that light up when they are spoken, small groves of cypresses, copy buttons.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const fa = (x, digits) => (digits === undefined ? String(x) : Number(x).toFixed(digits)).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]).replace(/\./g, '٫').replace(/^-/, '−');
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const [k, v] of Object.entries(props.attr ?? {})) e.setAttribute(k, v); e.append(...kids); return e; };

const audio = new Audio(); audio.preload = 'none'; let now = null;
export const player = {
  get playing() { return now; },
  // file: address of a sound; on: { start, tick(seconds, share), end, fail }. Starting one sound ends the one before it.
  async play(file, on = {}) {
    this.stop(); const me = now = { file, on }; audio.src = file; on.start?.();
    try { await audio.play(); } catch (e) { if (now === me) { now = null; on.end?.(); if (e.name !== 'AbortError') on.fail?.(e); } return; }
    if (now !== me) return; const tick = () => { if (now !== me) return; const t = audio.currentTime, d = audio.duration || 1; on.tick?.(t, Math.min(1, t / d)); requestAnimationFrame(tick); }; tick();
  },
  stop() { if (!now) return; const old = now; now = null; audio.pause(); old.on.end?.(false); },
  toggle(file, on) { if (now?.file === file) this.stop(); else this.play(file, on); },
};
audio.addEventListener('ended', () => { const old = now; now = null; old?.on.end?.(true); });
audio.addEventListener('pause', () => { if (now && audio.paused && !audio.ended) player.stop(); });                 // headphones out, a media key, a phone call
addEventListener('pagehide', () => player.stop());

// Fonts that arrive late change the height of everything above: go once more to the place that was asked for, unless the reader has moved.
if (location.hash.length > 1 && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  let still = true; for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { still = false; }, { once: true, passive: true });
  const land = () => { const place = document.getElementById(location.hash.slice(1)); if (still && place) place.scrollIntoView({ behavior: 'instant' }); }; addEventListener('load', land, { once: true }); document.fonts.addEventListener('loadingdone', land);
}

// Writes a text word by word and returns light(seconds): which words have been spoken by then.
export function words(box, clip, { gap = ' ' } = {}) {
  box.replaceChildren(...clip.words.flatMap(([w], i) => [el('span', { textContent: w }), i < clip.words.length - 1 ? gap : ''])); const spans = [...box.querySelectorAll('span')];
  return { spans, light(t) { box.classList.toggle('on', t !== null); spans.forEach((s, i) => s.classList.toggle('said', t !== null && t >= clip.words[i][1] - .06)); } };
}

// A row of cypresses with its reflection: a recording that can be seen. Read from right to left, like the text.
export class Grove {
  constructor(canvas, { colour = '#1c5a45', lit = '#58a82a', water = '#8fc2b2', reflect = .32 } = {}) { Object.assign(this, { canvas, colour, lit, water, reflect, share: -1, span: 1, levels: [] }); new ResizeObserver(() => this.draw()).observe(canvas); }
  show(levels, span = 1) { this.levels = levels; this.to = span; if (calm.matches) { this.span = span; this.draw(); return; } const from = this.span, t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 4; this.span = from + (span - from) * e; this.draw(); if (k < 1 && this.to === span) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  set(share) { this.share = share; this.draw(); }
  draw() {
    const c = this.canvas, s = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w || !this.levels.length) return; if (c.width !== Math.round(w * s)) { c.width = Math.round(w * s); c.height = Math.round(h * s); } const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, w, h);
    const W = w * this.span, n = Math.max(12, Math.round(W / 11)), ground = h * (1 - this.reflect), v = this.levels, cell = W / n;
    for (const [flip, alpha, squeeze] of [[1, 1, 1], [-1, .26, this.reflect / (1 - this.reflect)]]) { x.globalAlpha = alpha; for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.floor(i * v.length / n); k < Math.max(Math.floor(i * v.length / n) + 1, Math.floor((i + 1) * v.length / n)); k++) m = Math.max(m, v[k]); const tall = (ground - 4) * (.05 + .95 * m) * squeeze, half = Math.min(cell * .46, tall * .22), cx = w - (i + .5) * cell, y = (u) => ground - flip * u * tall;
      x.beginPath(); x.moveTo(cx, y(1)); x.bezierCurveTo(cx + half * .5, y(.74), cx + half * 1.15, y(.42), cx + half * .9, y(.16)); x.quadraticCurveTo(cx + half * .6, y(.03), cx, y(.03)); x.quadraticCurveTo(cx - half * .6, y(.03), cx - half * .9, y(.16)); x.bezierCurveTo(cx - half * 1.15, y(.42), cx - half * .5, y(.74), cx, y(1)); x.fillStyle = this.share >= 0 && (i + .4) / n <= this.share ? this.lit : this.colour; x.fill(); } }
    x.fillStyle = this.water; x.globalAlpha = .45; x.fillRect(0, ground, w, 1.5); x.globalAlpha = 1; x.fillRect(w - W, ground, W, 1.5);
  }
}

export function copyButtons(root = document) {
  root.querySelectorAll('.codebox').forEach((box) => { if (box.querySelector('.copy')) return; const b = el('button', { type: 'button', className: 'copy', textContent: 'کپی' }), live = el('span', { className: 'hide', attr: { role: 'status' } }); let back;
    b.onclick = async () => { const text = box.querySelector('code').dataset.copy ?? box.querySelector('code').textContent; try { await navigator.clipboard.writeText(text); b.textContent = live.textContent = 'کپی شد'; } catch { const r = document.createRange(); r.selectNodeContents(box.querySelector('code')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = live.textContent = 'انتخاب شد، ⌘C را بزن'; } clearTimeout(back); back = setTimeout(() => { b.textContent = 'کپی'; live.textContent = ''; }, 2200); }; box.append(b, live); });
}
