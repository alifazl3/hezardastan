// When nobody has touched the page for a minute, its scenes hold still and the graphics card rests. The next movement wakes them.
const LONG = 60000, scenes = new Set(); let seen = performance.now();
for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(type, () => { const slept = tired(); seen = performance.now(); if (slept) scenes.forEach((s) => s.wake()); }, { passive: true });
export const tired = () => performance.now() - seen > LONG;
export const rests = (scene) => scenes.add(scene);
