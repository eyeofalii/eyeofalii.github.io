/* ------------------------------------------------------------
   THE MAP ON THE PROJECTS PAGE
   The pictures and where they sit are in projects.html.
   Each picture is cropped to a square, and shown whole when you go to it.
   Pointing at a picture draws its project's line, which visits the
   project's pictures in the order they are written.
   ------------------------------------------------------------ */

/* Easy to change */
const ZOOM_START = 0.5;   // how close you are when the page opens (1 = full size)
const ZOOM_MOST = 4;       // the closest you can get
const WAVE = 0.05;         // how much the line wanders (0 = straight)
const LOOP = 46;           // the size of the loops in the line (0 = none)
const DRAW = 1.4;          // seconds the line takes to draw itself

/* The working parts. You should not need to change anything below this line. */
const page = document.documentElement;
const memory = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
page.dataset.view = memory.get('view') === 'grid' ? 'grid' : 'map';   // before the page shows, so nothing jumps

document.addEventListener('DOMContentLoaded', () => {
  const map = document.querySelector('.map');
  const world = map.querySelector('.world');
  const trails = [...world.querySelectorAll('.trail')];
  const note = document.querySelector('.note');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = (n, low, high) => Math.max(low, Math.min(high, n));

  /* ---- Reads the pictures ---- */
  const pins = [];
  trails.forEach(trail => {
    const link = trail.querySelector('h2 a');
    trail.pins = [...trail.querySelectorAll('figure')].map(figure => {
      const img = figure.querySelector('img');
      const at = name => parseFloat(figure.style.getPropertyValue(name));
      const w = at('--w'), shape = img.getAttribute('width') / img.getAttribute('height');
      const pin = { figure, img, trail, x: at('--x'), y: at('--y'), w, h: w, cx: at('--x') + w / 2, cy: at('--y') + w / 2 };
      // The whole picture, and how far it reaches past its square on the left and the top.
      const focus = at('--focus'), part = Number.isNaN(focus) ? 0.5 : focus;
      const whole = pin.whole = { w: w * Math.max(1, shape), h: w * Math.max(1, 1 / shape) };
      whole.x = (whole.w - w) * part;
      whole.y = (whole.h - w) * part;
      for (const k in whole) figure.style.setProperty(`--whole-${k}`, `${whole[k]}px`);
      const more = document.createElement('a');
      more.href = link.href;
      more.textContent = 'View project';
      more.tabIndex = -1;
      let words = figure.querySelector('figcaption');
      if (!words) figure.append(words = document.createElement('figcaption'));
      const text = document.createElement('span');
      text.append(...words.childNodes);
      words.append(text, more);
      pins.push(pin);
      return pin;
    });
    const first = trail.pins[0], name = trail.querySelector('h2');
    name.style.setProperty('--x', first.x);
    name.style.setProperty('--y', first.y + first.h);
  });

  /* ---- Draws the line ---- */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  world.prepend(svg);
  let bend = 0;
  function between(a, b) {
    const dx = b.cx - a.cx, dy = b.cy - a.cy, long = Math.hypot(dx, dy) || 1;
    const nx = -dy / long, ny = dx / long, k = ++bend;
    const side = k % 2 ? 1 : -1, waves = 1 + Math.round(long / 420), steps = Math.max(12, Math.round(long / 14));
    const loop = LOOP * (0.8 + (k * 7 % 5) / 10), wide = Math.min(0.3, loop * 4 / long);
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let along = t * long, off = side * long * WAVE * Math.sin(Math.PI * t) ** 0.5 * Math.sin(Math.PI * 2 * waves * t + k);
      if (k % 4 === 2 && long > 380) {                       // now and then, a loop
        const u = limit((t - 0.5) / wide + 0.5, 0, 1) * Math.PI * 2;
        along += loop * Math.sin(u) * 1.3;
        off += side * loop * (1 - Math.cos(u));
      }
      points.push([a.cx + dx / long * along + nx * off, a.cy + dy / long * along + ny * off]);
    }
    return points;
  }
  trails.forEach(trail => {
    if (trail.pins.length < 2) return;
    const points = [], starts = [0];
    trail.pins.slice(1).forEach((pin, i) => {
      points.push(...between(trail.pins[i], pin));
      starts.push(points.length - 1);
    });
    let d = `M${points[0].map(Math.round)}`, long = 0;
    const reach = points.map((p, i) => long += i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i], [u, v] = points[i + 1];
      d += `Q${x.toFixed(1)},${y.toFixed(1)} ${((x + u) / 2).toFixed(1)},${((y + v) / 2).toFixed(1)}`;
    }
    trail.pins.forEach((pin, i) => pin.along = reach[starts[i]] / long);   // where on the line each picture is, 0 to 1
    const path = trail.line = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', 1);
    path.setAttribute('class', 'line');
    svg.append(path);
  });
  // The line grows out of the picture you point at, in both directions.
  function grow(trail, from) {
    if (!trail.line || calm.matches) return;
    trail.line.getAnimations().forEach(a => a instanceof CSSTransition || a.cancel());
    trail.line.animate([
      { strokeDasharray: '0 2', strokeDashoffset: -from },
      { strokeDasharray: '1 2', strokeDashoffset: 0 },
    ], { duration: DRAW * 1000, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  }

  /* ---- Where you are: now eases towards aim ---- */
  let now = { x: 0, y: 0, z: 1 }, aim = { ...now }, pace = 90, frame = 0, before = 0;
  let shown = pins, near = null, back = null, fitted = 1, whole = 1;
  const size = () => ({ w: map.clientWidth, h: map.clientHeight });

  function bounds(list) {
    const x = Math.min(...list.map(p => p.x)), y = Math.min(...list.map(p => p.y));
    return { x, y, w: Math.max(...list.map(p => p.x + p.w)) - x, h: Math.max(...list.map(p => p.y + p.h)) - y };
  }
  function fit(list) {                                       // the view that shows all of these pictures
    const { w, h } = size(), box = bounds(list), z = Math.min((w - 60) / box.w, (h - 210) / box.h);
    return { z, x: w / 2 - (box.x + box.w / 2) * z, y: h / 2 - 10 - (box.y + box.h / 2) * z };
  }
  function keep(view) {                                      // never lose the map off the side of the screen
    const { w, h } = size(), box = bounds(shown);
    const z = limit(view.z, fitted, ZOOM_MOST);
    const loose = (1 - (whole / z) ** 3) / 2;              // fully zoomed out, everything sits in the middle
    const x = w / 2 - (box.x + box.w / 2) * z, y = h / 2 - 10 - (box.y + box.h / 2) * z;
    return { z,
      x: limit(view.x, x - box.w * z * loose, x + box.w * z * loose),
      y: limit(view.y, y - box.h * z * loose, y + box.h * z * loose) };
  }
  function paint() {
    world.style.transform = `translate(${now.x}px, ${now.y}px) scale(${now.z})`;
    if (paint.z !== now.z) {
      world.style.setProperty('--z', paint.z = now.z);
      const level = Math.log(now.z / fitted) / Math.log(ZOOM_MOST / fitted);
      gauge.style.setProperty('--level', limit(level, 0, 1));
    }
  }
  function tick(time) {
    const part = calm.matches ? 1 : 1 - Math.exp(-Math.min(200, time - before || 16) / pace);
    before = time;
    for (const k of 'xyz') now[k] += (aim[k] - now[k]) * part;
    const there = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) < 0.2 && Math.abs(aim.z / now.z - 1) < 0.0005;
    if (there) now = { ...aim };
    paint();
    frame = there ? 0 : requestAnimationFrame(tick);
  }
  function go(view, slow = 90) {
    aim = keep(view);
    pace = slow;
    if (!near) remember();
    if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function remember() { memory.set('place', { ...aim, w: size().w }); }   // so Close brings you back to the same spot
  function zoom(by, px = size().w / 2, py = size().h / 2, slow = 90) {   // keeps the point under the mouse still
    const z = limit(aim.z * by, fitted, ZOOM_MOST), k = z / aim.z;
    leave();
    go({ z, x: px - (px - aim.x) * k, y: py - (py - aim.y) * k }, slow);
  }

  /* ---- Pointing at a project ---- */
  function point(trail, pin) {
    if (point.at === trail) return;
    point.at = trail;
    map.classList.toggle('pointing', !!trail);
    trails.forEach(t => {
      t.classList.toggle('on', t === trail);
      t.line?.classList.toggle('on', t === trail);
    });
    if (!trail) { note.replaceChildren(); return; }
    grow(trail, (pin || trail.pins[0]).along || 0);
    const name = document.createElement('strong');
    name.textContent = trail.querySelector('h2').textContent;
    note.replaceChildren(name, document.createElement('br'), trail.querySelector('p').textContent);
  }
  map.addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse' && !held.size && !near) {
      const figure = event.target.closest('figure');
      point(event.target.closest('.trail'), pins.find(p => p.figure === figure));
    }
  });
  map.addEventListener('pointerleave', () => near || point(null));

  /* ---- Going to one picture ---- */
  function visit(pin) {
    if (!near) back = { ...aim };
    near?.figure.classList.remove('near');
    near?.figure.querySelector('a').setAttribute('tabindex', -1);
    near = pin;
    pin.figure.classList.add('near');
    pin.figure.querySelector('a').tabIndex = 0;
    point(pin.trail, pin);
    const { w, h } = size(), all = pin.whole, z = limit(Math.min((w - 48) / all.w, (h - 270) / all.h, 1000 / all.w), fitted, ZOOM_MOST);
    go({ z, x: w / 2 - (pin.x - all.x + all.w / 2) * z, y: h / 2 - 12 - (pin.y - all.y + all.h / 2) * z }, 190);
    const enlarge = path => path.replace('images/map/', 'images/');
    const large = enlarge(pin.img.getAttribute('src'));
    if (large !== pin.img.getAttribute('src')) {             // swaps in the sharp picture once it has arrived
      const sharp = new Image();
      sharp.src = large;
      sharp.decode().then(() => {
        const { day, night } = pin.img.dataset;              // a picture with a night version: see mode.js
        if (night) Object.assign(pin.img.dataset, { day: enlarge(day), night: enlarge(night) });
        pin.img.src = enlarge(pin.img.getAttribute('src'));
      }, () => {});
    }
  }
  function leave(home) {
    if (!near) return;
    near.figure.classList.remove('near');
    near.figure.querySelector('a').tabIndex = -1;
    near = null;
    point(null);
    if (home && back) go(back, 190);
  }

  /* ---- Mouse, fingers and trackpad ---- */
  const held = new Map();
  let start = null, moved = 0, speed = { x: 0, y: 0 }, last = 0;
  const spot = event => { const box = map.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  function grip() {                                          // the middle of the fingers, and how far apart they are
    const [a, b = a] = [...held.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  map.addEventListener('pointerdown', event => {
    if (event.button || event.target.closest('a')) return;
    held.set(event.pointerId, spot(event));
    if (held.size === 1) { moved = 0; aim = { ...now }; start = event.target; }
    speed = { x: 0, y: 0 };
    last = event.timeStamp;
  });
  addEventListener('pointermove', event => {
    if (!held.has(event.pointerId)) return;
    const was = grip();
    held.set(event.pointerId, spot(event));
    const is = grip(), dx = is.x - was.x, dy = is.y - was.y;
    moved += Math.abs(dx) + Math.abs(dy) + Math.abs(is.far - was.far);
    if (moved < 5) return;
    if (!map.classList.contains('moving')) { map.classList.add('moving'); map.setPointerCapture(event.pointerId); leave(); }
    const k = was.far > 10 && is.far > 10 ? limit(now.z * is.far / was.far, fitted, ZOOM_MOST) / now.z : 1;
    aim = keep({ z: now.z * k, x: is.x - (was.x - now.x) * k, y: is.y - (was.y - now.y) * k });
    now = { ...aim };
    paint();
    remember();
    const time = Math.max(1, event.timeStamp - last), blend = Math.min(1, time / 40);
    speed.x += (dx / time - speed.x) * blend;
    speed.y += (dy / time - speed.y) * blend;
    last = event.timeStamp;
  });
  function release(event) {
    if (!held.delete(event.pointerId) || held.size) return;
    map.classList.remove('moving');
    if (moved >= 5) {                                        // lets go gently
      const glide = event.timeStamp - last < 60 ? 260 : 0;
      go({ z: aim.z, x: aim.x + speed.x * glide, y: aim.y + speed.y * glide }, 220);
      return;
    }
    if (event.type === 'pointercancel') return;
    const figure = start?.closest('figure'), pin = pins.find(p => p.figure === figure);
    if (!pin) { near ? leave(true) : event.pointerType !== 'mouse' && point(null); return; }
    if (pin === near) figure.querySelector('a').click(); else visit(pin);
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  map.addEventListener('wheel', event => {
    event.preventDefault();
    const { x, y } = spot(event), unit = event.deltaMode === 1 ? 18 : 1;
    if (event.ctrlKey || event.metaKey) return zoom(Math.exp(limit(-event.deltaY * unit, -60, 60) * 0.01), x, y, 40);
    leave();
    go({ z: aim.z, x: aim.x - event.deltaX * unit, y: aim.y - event.deltaY * unit }, 60);
  }, { passive: false });
  // Safari reports a trackpad pinch in its own way. Phones are handled above.
  let pinch = 1;
  map.addEventListener('gesturestart', event => { event.preventDefault(); pinch = 1; });
  map.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (held.size) return;
    const { x, y } = spot(event);
    zoom(event.scale / pinch, x, y, 40);
    pinch = event.scale;
  });
  map.addEventListener('dragstart', event => event.preventDefault());

  /* ---- Keyboard ---- */
  addEventListener('keydown', event => {
    if (page.dataset.view !== 'map' || event.metaKey || event.ctrlKey || event.altKey) return;
    const step = { ArrowLeft: [140, 0], ArrowRight: [-140, 0], ArrowUp: [0, 140], ArrowDown: [0, -140] }[event.key];
    if (step) { event.preventDefault(); leave(); go({ z: aim.z, x: aim.x + step[0], y: aim.y + step[1] }, 140); }
    else if (event.key === '+' || event.key === '=') zoom(1.5, undefined, undefined, 140);
    else if (event.key === '-') zoom(1 / 1.5, undefined, undefined, 140);
    else if (event.key === 'Escape') leave(true);
  });
  trails.forEach(trail => trail.querySelector('h2 a').addEventListener('focus', event => {
    if (!event.target.matches(':focus-visible')) return;
    leave();
    point(trail);
    const { w, h } = size(), first = trail.pins[0], z = Math.max(now.z, ZOOM_START);
    go({ z, x: w / 2 - first.cx * z, y: h / 2 - first.cy * z }, 190);
  }));
  map.addEventListener('scroll', () => map.scrollTo(0, 0));

  /* ---- Buttons ---- */
  const gauge = document.querySelector('.gauge');
  gauge.addEventListener('click', event => {
    const way = event.target.closest('button')?.dataset.zoom;
    if (way) zoom(way === 'in' ? 1.6 : 1 / 1.6, undefined, undefined, 140);
  });

  document.querySelectorAll('.filter button').forEach(button => button.addEventListener('click', () => {
    const kind = button.dataset.show;
    leave();
    trails.forEach((trail, i) => {
      const fits = t => t && (kind === 'all' || t.dataset.kind === kind);
      trail.classList.toggle('off', !fits(trail));
      trail.line?.classList.toggle('off', !fits(trail));
    });
    shown = pins.filter(pin => !pin.trail.classList.contains('off'));
    if (page.dataset.view === 'map') { const all = fit(shown); whole = all.z; fitted = Math.min(fitted, whole);
      if (size().w < 760 && all.z < 0.2) { const k = 0.2 / all.z, { w, h } = size(); go({ z: 0.2, x: w / 2 - (w / 2 - all.x) * k, y: h / 2 - (h / 2 - all.y) * k }, 260); }
      else go(all, 260);
     }
  }));

  const filter = document.querySelector('.filter'), place = filter.nextElementSibling;
  const views = [...document.querySelectorAll('[data-to]')];
  function view(name) {
    page.dataset.view = name;
    memory.set('view', name);
    views.forEach(button => button.setAttribute('aria-pressed', button.dataset.to === name));
    if (name === 'map') { document.querySelector('.tools').append(filter); scrollTo(0, 0); settle(); }
    else place.before(filter);
  }
  views.forEach(button => button.addEventListener('click', () => view(button.dataset.to)));

  /* ---- Opening the page, and changing the size of the window ---- */
  function settle() {
    const { w, h } = size(), small = w < 760;
    if (!w) return;
    whole = fit(shown).z;
    fitted = small ? Math.min(whole * 1.6, 0.3) : whole;
    const spot = memory.get('place');
    if (spot && Math.abs(spot.w - w) < 2) aim = keep(spot);
    else {
      const first = pins[0], z = small ? 0.42 : limit(ZOOM_START * w / 1440, 0.36, 1);
      aim = keep({ z, x: w * (small ? 0.5 : 0.32) - first.cx * z, y: h * (small ? 0.42 : 0.36) - first.cy * z });
    }
    now = { ...aim };
    paint();
  }
  view(page.dataset.view);
  let width = size().w;
  addEventListener('resize', () => {
    if (page.dataset.view !== 'map') return;
    const was = width;
    width = size().w;
    if (was !== width) { leave(); settle(); } else go(aim);
  });
  page.classList.add('ready');
});
