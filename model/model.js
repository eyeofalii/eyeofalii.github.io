/* ------------------------------------------------------------
   THE 3D MODEL
   Opens when someone presses a button inside <div class="model">.
   Nothing is downloaded until then. The shape comes from the .bin
   file named in data-model, made from the Rhino file. Where you
   start and what the buttons do is in the file named in data-moves.
   three.js (the file beside this one) is the free library that draws it.
   ------------------------------------------------------------ */

import { read, build } from './scene.js?v=2';

const here = new URL('.', import.meta.url).href;
document.querySelectorAll('.model button').forEach(button => button.addEventListener('click', () => open(button)));

async function open(button) {
  const box = button.closest('.model');
  const stage = document.createElement('dialog');
  stage.className = 'stage';
  stage.setAttribute('aria-label', '3D model');
  stage.innerHTML = `
    <div class="bar"><span></span><button data-do="close">Close (×)</button></div>
    <div class="space"><p role="status">Loading the model</p></div>
    <div class="bar foot"><p>Drag to turn, ${matchMedia('(pointer: coarse)').matches ? 'pinch to zoom, two fingers to move' : 'scroll to zoom, right drag to move'}</p>
      <nav><button data-do="start" disabled>Reset</button></nav></div>`;
  stage.querySelector('span').textContent = box.dataset.name || '';
  document.body.append(stage);
  const corners = document.querySelectorAll('.mode, .music');
  stage.append(...corners);              // the Light / Dark switch and the music stay on screen here too
  stage.showModal();
  history.pushState({ model: true }, '');   // so the Back button closes the model

  let model, closed = false;
  // Runs before the picture viewer's own Back handling in site.js, and keeps it out of this.
  const back = event => {
    event.stopImmediatePropagation();
    removeEventListener('popstate', back, true);
    if (stage.open) stage.close();
    button.focus({ preventScroll: true });
  };
  addEventListener('popstate', back, true);
  stage.addEventListener('close', () => {
    closed = true;
    if (history.state?.model) history.back();
    document.body.append(...corners);
    model?.end();
    stage.remove();
    button.focus({ preventScroll: true });
  });
  stage.addEventListener('click', event => {
    const what = event.target.dataset.do;
    if (what === 'close') stage.close();
    if (what === 'start') model.reset();
  });

  const word = stage.querySelector('.space p');
  try {
    const [three, data, { default: moves }] = await Promise.all([import(here + 'three.js'), read(new URL(box.dataset.model, document.baseURI).href), import(new URL(box.dataset.moves, document.baseURI).href)]);
    if (closed) return;
    model = view(three, data, stage.querySelector('.space'), moves);
    word.textContent = '';
    stage.querySelector('nav').prepend(...moves.buttons.map((which, i) => {
      const b = document.createElement('button');
      b.textContent = which.name[0];
      b.addEventListener('click', () => { b.textContent = which.name[model.press(i) ? 1 : 0]; });
      return b;
    }));
    stage.querySelectorAll('nav button').forEach(b => b.disabled = false);
  } catch (error) {
    console.error(error);
    word.textContent = 'The model could not open in this browser. The drawings on the page show the same building.';
  }
}

// The full screen view: turn it, zoom in, press the buttons.
function view(T, parts, space, moves) {
  const model = build(T, parts, space), { canvas, camera, groups } = model;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D model you can turn with the arrow keys');

  const controls = new T.OrbitControls(camera, canvas);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.enableDamping = !calm;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2;
  controls.maxDistance = 90;
  controls.zoomToCursor = true;
  controls.maxPolarAngle = Math.PI * 0.62;

  // Draws only when something changed, so it doesn't drain a phone.
  let asked = 0;
  const draw = () => { asked = 0; controls.update(); if (step()) ask(); model.draw(); };
  const ask = () => { asked ||= requestAnimationFrame(draw); };

  // What the buttons move. Each one goes from 0 to 1 and back in a little under a second.
  const begin = moves.begin ? [[moves.begin, 1]] : [], state = moves.buttons.map(() => ({ on: false, at: 0 }));
  let last = 0;
  function step() {
    const now = performance.now(), by = calm ? 1 : Math.min(50, now - last) / 900;
    last = now;
    let moving = false;
    for (const s of state) {
      const aim = s.on ? 1 : 0;
      if (s.at === aim) continue;
      s.at = aim > s.at ? Math.min(1, s.at + by) : Math.max(0, s.at - by);
      moving = true;
    }
    if (moving) place();
    return moving;
  }
  function place() {
    const smooth = t => t * t * (3 - 2 * t);
    model.pose([...begin, ...moves.buttons.flatMap((b, i) => b.move ? [[b.move, smooth(state[i].at)]] : [])]);
  }
  place();
  controls.addEventListener('change', ask);
  model.onColour(ask);

  function reset() {
    const a = moves.start.turn * Math.PI / 180, b = moves.start.height * Math.PI / 180, up = moves.start.middle;
    const wide = Math.max(1, 1.4 / camera.aspect);
    const d = moves.start.distance * wide;
    controls.target.set(0, up, 0);
    camera.position.set(Math.sin(a) * Math.cos(b) * d, up + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
    controls.maxDistance = d * 1.6;
    controls.update();
    ask();
  }
  let sized = false;
  const size = () => {
    const { clientWidth: w, clientHeight: h } = space;
    if (!w || !h) return;
    model.size(w, h);
    if (!sized) { sized = true; reset(); }
    draw();
  };

  const watchSize = new ResizeObserver(size);
  watchSize.observe(space);

  // Arrow keys turn the model, + and - zoom.
  canvas.addEventListener('keydown', event => {
    const turn = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const zoom = { '+': 0.88, '=': 0.88, '-': 1.14 }[event.key];
    if (!turn && !zoom) return;
    event.preventDefault();
    const from = camera.position.clone().sub(controls.target);
    let far = from.length(), up = Math.acos(from.y / far), round = Math.atan2(from.x, from.z);
    if (turn) { round += turn[0] * 0.12; up = Math.min(controls.maxPolarAngle, Math.max(0.02, up + turn[1] * 0.1)); }
    if (zoom) far = Math.min(controls.maxDistance, Math.max(controls.minDistance, far * zoom));
    camera.position.set(Math.sin(round) * Math.sin(up), Math.cos(up), Math.cos(round) * Math.sin(up)).multiplyScalar(far).add(controls.target);
    controls.update();
    ask();
  });

  return {
    reset,
    press(i) {
      const on = state[i].on = !state[i].on;
      for (const name of moves.buttons[i].hide || []) groups[name].visible = !on;
      last = performance.now();
      ask();
      return on;
    },
    end() {
      cancelAnimationFrame(asked);
      watchSize.disconnect();
      controls.dispose();
      model.end();
    },
  };
}
