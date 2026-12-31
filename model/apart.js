/* ------------------------------------------------------------
   THE ARCHIVE THAT COMES APART AS YOU SCROLL
   Works on <section class="apart">. The model is downloaded when
   the reader gets near it. motion.js (the file beside this one) is
   the free Motion library: it follows the scrolling and gives the
   movement a little weight.
   ------------------------------------------------------------ */

/* ---------- Easy to change ---------- */
const LENGTH = 6;                                  // how much scrolling it takes, in screens
const SPRING = { stiffness: 90, damping: 22 };     // the weight. Lower damping = more bounce
const TURN = [34, 50];                             // where you stand at the start and at the end, in degrees around
const HEIGHT = [30, 22];                           // the same, in degrees up

// What moves at each step, in metres: [along the building, across it, up].
// The steps match the lines of the <ol> on the page, after the first. The last line is what stays.
const STEPS = [
  { roof: [0, 0, 13], fascia: [0, 0, 13] },
  { rails: [0, 0, 8.8] },
  { 'louvres-left': [0, -5, 0], 'louvres-right': [0, 5, 0] },
  { 'windows-left': [0, -2.4, 0], 'glass-left': [0, -2.4, 0], 'windows-right': [0, 2.4, 0], 'glass-right': [0, 2.4, 0],
    'windows-front': [-3, 0, 0], 'glass-front': [-3, 0, 0], 'windows-back': [3, 0, 0], 'glass-back': [3, 0, 0] },
  { contents: [0, 0, 4.6] },
  { floor: [0, 0, 2] },
];

import { read, build } from './scene.js?v=1';
const here = new URL('.', import.meta.url).href;
const works = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

// People who ask their device for less motion, or whose browser can't show 3D, get a still picture and the list.
if (works && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.apart').forEach(section => {
  section.classList.add('tall');
  section.style.setProperty('--length', LENGTH);
  const near = new IntersectionObserver(seen => {
    if (!seen.some(s => s.isIntersecting)) return;
    near.disconnect();
    start(section).catch(error => { console.error(error); section.classList.remove('tall'); });
  }, { rootMargin: '150% 0px' });
  near.observe(section);
});

async function start(section) {
  const space = section.querySelector('.space'), names = [...section.querySelectorAll('li')];
  const [T, M, parts] = await Promise.all([
    import(here + 'three.js'), import(here + 'motion.js'), read(new URL(section.dataset.model, document.baseURI).href),
  ]);
  const model = build(T, parts, space), { camera, groups } = model;
  model.canvas.setAttribute('aria-hidden', 'true');

  // The first bit of scrolling shows the building whole, the last bit shows it apart.
  const from = 0.05, to = 0.88, each = (to - from) / STEPS.length;
  const moves = STEPS.flatMap((step, i) => Object.entries(step).map(([name, by]) => ({
    group: groups[name], by,
    how: M.transform([from + i * each, from + (i + 1) * each], [0, 1], { ease: M.easeInOut }),
  })));
  const slow = M.transform([from, 1], [0, 1], { ease: M.easeInOut });

  const progress = M.motionValue(0), felt = M.springValue(progress, { ...SPRING, skipInitialAnimation: true });
  let seen = false, asked = 0, now = -1;

  const draw = () => {
    asked = 0;
    const p = Math.min(1, Math.max(0, felt.get()));
    for (const { group, by, how } of moves) group.position.set(...by.map(v => v * how(p)));
    look(slow(p));
    model.draw(40);
    const step = p < from ? 0 : Math.min(names.length - 1, 1 + Math.floor((p - from) / each));
    if (step !== now) { now = step; names.forEach((n, i) => n.classList.toggle('now', i === step)); }
  };
  const ask = () => { if (seen) asked ||= requestAnimationFrame(draw); };

  // Steps back just far enough to keep every part in view.
  function look(p) {
    const mix = ([a, b]) => (a + (b - a) * p) * Math.PI / 180;
    const a = mix(TURN), b = mix(HEIGHT);
    const back = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const right = [Math.cos(a), 0, -Math.sin(a)];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const corners = Object.values(groups).flatMap(({ position: o, userData: { low, high } }) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const x = (i & 1 ? high : low)[0] + o.x, y = (i & 2 ? high : low)[1] + o.y, z = (i & 4 ? high : low)[2] + o.z;
      const spot = [x, z, -y];                       // three.js has y up
      return [dot(spot, right), dot(spot, up), dot(spot, back)];
    }));
    const tall = Math.tan(camera.fov * Math.PI / 360) * 0.94, wide = tall * camera.aspect;
    // The nearest place where the left and right (then top and bottom) edges both fit.
    const fit = (axis, half) => {
      const plus = Math.max(...corners.map(c => c[axis] + c[2] * half)), minus = Math.max(...corners.map(c => -c[axis] + c[2] * half));
      return [(plus + minus) / 2 / half, (plus - minus) / 2];
    };
    const [d1, cx] = fit(0, wide), [d2, cy] = fit(1, tall), d = Math.max(d1, d2);
    const spot = [0, 1, 2].map(i => right[i] * cx + up[i] * cy + back[i] * d);
    camera.position.set(...spot);
    camera.lookAt(spot[0] - back[0], spot[1] - back[1], spot[2] - back[2]);
  }

  const size = () => {
    if (!space.clientWidth || !space.clientHeight) return;
    model.size(space.clientWidth, space.clientHeight);
    draw();
  };
  new ResizeObserver(size).observe(space);
  new IntersectionObserver(all => { seen = all.at(-1).isIntersecting; ask(); }).observe(space);
  model.onColour(ask);
  felt.on('change', ask);
  M.scroll(p => progress.set(p), { target: section, offset: ['start start', 'end end'] });
  size();
  section.classList.add('ready');
}
