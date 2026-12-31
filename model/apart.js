/* ------------------------------------------------------------
   THE MODEL THAT COMES APART AS YOU SCROLL
   Works on <section class="apart">. What moves at each step is in the
   file named in data-moves (unkept.js or pavilion.js). The model is
   downloaded when the reader gets near it. motion.js (the file beside this one) is
   the free Motion library: it follows the scrolling and gives the
   movement a little weight.
   ------------------------------------------------------------ */

import { read, build } from './scene.js?v=2';
const here = new URL('.', import.meta.url).href;
const works = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

// People who ask their device for less motion, or whose browser can't show 3D, get a still picture and the list.
if (works && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.apart').forEach(section => {
  section.classList.add('tall');
  const near = new IntersectionObserver(seen => {
    if (!seen.some(s => s.isIntersecting)) return;
    near.disconnect();
    start(section).catch(error => { console.error(error); section.classList.remove('tall'); });
  }, { rootMargin: '150% 0px' });
  near.observe(section);
});

async function start(section) {
  const space = section.querySelector('.space'), names = [...section.querySelectorAll('li')];
  const [T, M, parts, { default: moves }] = await Promise.all([
    import(here + 'three.js'), import(here + 'motion.js'), read(new URL(section.dataset.model, document.baseURI).href),
    import(new URL(section.dataset.moves, document.baseURI).href),
  ]);
  const model = build(T, parts, space), { camera, groups } = model;
  model.canvas.setAttribute('aria-hidden', 'true');

  // The first bit of scrolling shows the building whole, the last bit shows it apart.
  const from = 0.05, to = 0.88, each = (to - from) / moves.steps.length;
  const steps = moves.steps.map((step, i) => [step, M.transform([from + i * each, from + (i + 1) * each], [0, 1], { ease: M.easeInOut })]);
  const begin = moves.begin ? [[moves.begin, 1]] : [];
  const slow = M.transform([from, 1], [0, 1], { ease: M.easeInOut });

  const progress = M.motionValue(0), felt = M.springValue(progress, { ...moves.spring, skipInitialAnimation: true });
  let seen = false, asked = 0, now = -1;

  const draw = () => {
    asked = 0;
    const p = Math.min(1, Math.max(0, felt.get()));
    model.pose([...begin, ...steps.map(([step, how]) => [step, how(p)])]);
    look(slow(p));
    model.draw(40);
    const step = p < from ? 0 : Math.min(names.length - 1, 1 + Math.floor((p - from) / each));
    if (step !== now) { now = step; names.forEach((n, i) => n.classList.toggle('now', i === step)); }
  };
  const ask = () => { if (seen) asked ||= requestAnimationFrame(draw); };

  // Steps back just far enough to keep every part in view.
  function look(p) {
    const mix = ([a, b]) => (a + (b - a) * p) * Math.PI / 180;
    const a = mix(moves.turn), b = mix(moves.height);
    const back = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const right = [Math.cos(a), 0, -Math.sin(a)];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const corners = Object.values(groups).flatMap(({ position: o, rotation, userData: { low, high } }) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const u = (i & 1 ? high : low)[0], v = (i & 2 ? high : low)[1], cos = Math.cos(rotation.z), sin = Math.sin(rotation.z);
      const x = u * cos - v * sin + o.x, y = u * sin + v * cos + o.y, z = (i & 4 ? high : low)[2] + o.z;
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
