import SOUND from '../data/sound.js';
import { player, words, Grove, copyButtons, fa, el, calm } from './ui.js';
import { Lake } from './lake.js';
import { Chrome } from './chrome.js';
import { PERCHED, VIEW, GLINTS, STAR, BEAK } from './mark.js';
import { DOWNLOAD } from './links.js';

const $ = (s) => document.querySelector(s), file = (name) => `audio/${name}.m4a`;
const SVG = (d, box, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
const PLAY = 'M3 2.2v11.6a.8.8 0 0 0 1.2.7l9.2-5.8a.8.8 0 0 0 0-1.4L4.2 1.5A.8.8 0 0 0 3 2.2Z', STOP = 'M3.4 2.6h9.2c.5 0 .8.3.8.8v9.2c0 .5-.3.8-.8.8H3.4a.8.8 0 0 1-.8-.8V3.4c0-.5.3-.8.8-.8Z';
const face = (button, on, text) => { button.querySelector('path').setAttribute('d', on ? STOP : PLAY); if (text) button.querySelector('span').textContent = text; };

/* the lake and the bird */
let lake, bird; const verse = SOUND.verse;
const soon = (make) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(make))), tight = matchMedia('(max-width: 900px)'), shape = () => (tight.matches ? { shore: .2, tall: .2 } : { shore: .235, tall: .21 });      // words and pictures first, then the two canvases
// the trees end below the top edge of the buttons, whatever the size of the window
const fit = () => { if (!lake || lake.dead) return; const L = $('#lake').getBoundingClientRect(), s = shape(), span = L.height * (1 - s.shore); lake.set({ ...s, tall: Math.max(.09, Math.min(s.tall, (L.top + span - $('#play').getBoundingClientRect().top - 6) / span / (tight.matches ? 1.08 : .9))) }); };
soon(() => { try { lake = new Lake($('#lake'), { trees: verse.levels, time: 'mist', ...shape() }); fit(); new ResizeObserver(fit).observe($('.hero .say')); new ResizeObserver(fit).observe($('.hero')); } catch (e) { console.warn('the lake stays a picture:', e.message); } });
soon(() => soon(() => { try { bird = new Chrome($('#bird'), { parts: PERCHED, view: VIEW, glints: GLINTS, onready: () => $('#perch').classList.add('live'), onfail: () => $('#perch').classList.remove('live') }); } catch (e) { console.warn('the bird stays a picture:', e.message); } }));
if (matchMedia('(hover: hover)').matches) $('.hero').addEventListener('pointermove', (e) => { const r = $('.hero').getBoundingClientRect(), b = $('#perch').getBoundingClientRect(); lake?.set({ mouseTo: [e.clientX / r.width, 1 - e.clientY / r.height] }); bird?.look(Math.max(-1, Math.min(1, (e.clientX - b.x - b.width / 2) / (r.width * .5))), Math.max(-1, Math.min(1, (b.y + b.height / 2 - e.clientY) / (r.height * .5)))); });

const box = $('#verse'), text = words(box, verse); text.spans[6].after(document.createElement('i'));
function fly(i) {                                                                 // a word leaves the beak as a star and lands where it is written
  if (calm.matches) return; const b = $('#perch').getBoundingClientRect(), w = text.spans[i].getBoundingClientRect(); if (b.bottom < 0 || w.top > innerHeight) return;
  const a = [b.x + b.width * BEAK[0], b.y + b.height * BEAK[1]], z = [w.x + w.width / 2, w.y + w.height * .42], s = SVG(STAR(17, 17, 17), '0 0 34 34', 'note'), up = [a[0] + (z[0] - a[0]) * .42 - 40, Math.min(a[1], z[1]) - 70 - 16 * (i % 3)]; document.body.append(s);
  const key = (p, k, r, o) => ({ transform: `translate(${p[0]}px, ${p[1]}px) scale(${k}) rotate(${r}deg)`, opacity: o }); const steps = []; for (let k = 0; k <= 10; k++) { const t = k / 10, q = [0, 1].map((n) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * up[n] + t * t * z[n]); steps.push({ ...key(q, .35 + .75 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - .3 * t), t * 90, t > .92 ? 0 : 1), offset: t }); }
  s.animate(steps, { duration: 620, easing: 'cubic-bezier(.35,.1,.45,1)' }).finished.finally(() => s.remove());
}
$('#play').onclick = () => { let sent = -1; const b = $('#play'); player.toggle(file('verse'), {
  start() { face(b, true, 'بس است'); lake?.time('sun'); },
  tick(t, share) { text.light(t); const n = verse.levels.length; lake?.set({ prog: share, levelTo: verse.levels[Math.min(n - 1, Math.floor(share * n))] }); while (sent + 1 < verse.words.length && t >= verse.words[sent + 1][1] - .6) fly(++sent); },
  end(whole) { face(b, false, whole ? 'دوباره' : 'گوش کن'); lake?.set({ levelTo: 0, ...(whole ? { prog: 1.02 } : { prog: -1 }) }); if (!whole) { lake?.time('sun', 0); } text.light(null); },
  fail() { b.querySelector('span').textContent = 'صدا پخش نشد'; } }); };

/* six birds on a branch. x, y: where the branch carries them, in its own picture */
const BIRDS = [['name', 'معرفی', 'green', 2280, 235, -3], ['story', 'داستان', 'pearl', 1905, 262, 4], ['question', 'پرسش', 'rose', 1500, 239, -2], ['number', 'ساعت و عدد', 'lime', 1082, 260, 3], ['names', 'نام‌ها', 'night', 658, 236, -4], ['journey', 'متن بلند', 'deep', 262, 253, 5]];
const said = $('#said'), stage = $('#stage'); let line;
const pick = (name) => { line = words(said, SOUND[name]); said.dataset.of = name; };
for (const [name, title, kind, x, y, tilt] of BIRDS) {
  const b = el('button', { type: 'button', attr: { 'aria-pressed': 'false', 'aria-label': `${title}: ${SOUND[name].text}`, style: `left:${x / 25.2}%;top:${(y + 290) / 8.1}%;--tilt:${tilt}deg` } }, el('img', { className: 'shut', src: `img/bird-${kind}-0.webp`, alt: '', width: 500, height: 460, loading: 'lazy' }), el('img', { className: 'open', src: `img/bird-${kind}-1.webp`, alt: '', width: 500, height: 460, loading: 'lazy' }), el('b', { textContent: title }));
  b.onclick = () => { if (said.dataset.of !== name) pick(name); player.toggle(file(name), { start() { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }, tick(t) { line.light(t); }, end() { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); if (said.dataset.of === name) line.light(null); }, fail() { said.textContent = 'این صدا پخش نشد. صفحه را یک بار تازه کن.'; said.dataset.of = ''; } }); };
  stage.append(b);
}
pick('name');

/* the command: free text gives a command; only the prepared sentence has sound, and only for the settings it was made with */
const RAIN = SOUND['rain-1-0.6'].text, input = $('#text'), cmd = $('#cmd'), hear = $('#hear'), hint = $('#hint'), grove = new Grove($('#grove')); input.value = RAIN;
const radios = (box, name, list, start) => { for (const [v, label] of list) box.append(el('label', {}, el('input', { type: 'radio', name, value: v, checked: v === start }), label)); };
radios($('#speed'), 'speed', [['0.7', 'آرام'], ['1', 'عادی'], ['1.4', 'تند'], ['2', 'دو برابر']], '1'); radios($('#lively'), 'lively', [['0', 'یکنواخت'], ['0.6', 'معمولی'], ['1.2', 'پرشور']], '0.6');
const quote = (t) => `'${t.trim().replace(/\s*\n\s*/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/^-/, ' -').replaceAll("'", "'\\''")}'`;
function build(moved) {
  const f = new FormData($('#maker')), speed = f.get('speed'), lively = f.get('lively'), t = input.value.trim(), name = `rain-${speed}-${lively}`, known = t === RAIN; if (player.playing?.maker !== undefined || moved) player.playing?.on.maker && player.stop();
  const flags = `${speed === '1' ? '' : ` --speed ${speed}`}${lively === '0.6' ? '' : ` --lively ${lively}`}`; cmd.replaceChildren('cd ~/Downloads/hezardastan\nbin/hz say ', el('bdi', { dir: 'auto', textContent: quote(t || 'متن') }), ...flags.split(/ (?=-)/).filter(Boolean).flatMap((f) => [' ', el('span', { className: 'nb', textContent: f })])); cmd.dataset.copy = `cd ~/Downloads/hezardastan\nbin/hz say ${quote(t || 'متن')}${flags}`;
  hear.disabled = !known; const note = !t ? 'اول چیزی بنویس.' : known ? `${fa(SOUND[name].seconds, 1)} ثانیه` : 'فقط جملهٔ نمونه اینجا صدا دارد. دستور را بردار و متنت را روی مک خودت بشنو.'; if (hint.textContent !== note) hint.textContent = note; grove.set(-1); grove.canvas.style.opacity = known ? 1 : .25; if (known) grove.show(SOUND[name].levels, SOUND[name].seconds / SOUND['rain-0.7-1.2'].seconds); return name;
}
$('#maker').addEventListener('input', () => build(true)); $('#maker').addEventListener('submit', (e) => e.preventDefault()); build();
hear.onclick = () => { const name = build(); player.toggle(file(name), { maker: true, start() { face(hear, true, 'بس است'); }, tick(_, share) { grove.set(share); }, end() { face(hear, false, 'با همین تنظیم بشنو'); grove.set(-1); }, fail() { hint.textContent = 'صدا پخش نشد. صفحه را یک بار تازه کن.'; } }); };

/* one mark changes the meaning */
const SAYS = { lion: [['می‌خواند ', 'شیرِ سلطانِ جنگل است', '، که معنا ندارد.'], ['حالا درست می‌خواند: ', 'شیر، سلطانِ جنگل است', '.']], seal: [['می‌خواند ', 'مِهر', '، یعنی محبت یا ماه مهر.'], ['حالا درست می‌خواند: ', 'مُهر', '، همان که پای نامه می‌زنند.']] };
document.querySelectorAll('.try').forEach((row) => { const w = row.querySelector('.word'), key = row.dataset.clip; w.onclick = () => { const on = w.getAttribute('aria-pressed') !== 'true'; w.setAttribute('aria-pressed', on); w.textContent = on ? w.dataset.on : w.dataset.off; const [a, q, z] = SAYS[key][+on]; row.querySelector('.is').replaceChildren(a, el('q', { textContent: q }), z); player.play(file(`${key}-${+on}`), { fail() { row.querySelector('.is').append(' صدایش پخش نشد؛ صفحه را یک بار تازه کن.'); } }); }; });

if (DOWNLOAD) { const a = $('#get'); a.href = DOWNLOAD; a.removeAttribute('aria-disabled'); $('#pending').remove(); }
copyButtons();

document.documentElement.classList.add('awake');
