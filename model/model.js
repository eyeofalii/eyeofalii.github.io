/* ------------------------------------------------------------
   THE 3D MODEL
   Opens when someone presses a button inside <div class="model">.
   Nothing is downloaded until then. The shape comes from the .bin
   file named in data-model, made from the Rhino file.
   three.js (the file beside this one) is the free library that draws it.
   ------------------------------------------------------------ */

/* ---------- Easy to change ---------- */
const START = { turn: 38, height: 32, distance: 1.08 };   // where you first stand: degrees around, degrees up, how far back

import { read, build } from './scene.js?v=1';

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
      <nav><button data-do="roof" disabled>Take the roof off</button><button data-do="start" disabled>Reset</button></nav></div>`;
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
    if (what === 'roof') event.target.textContent = model.roof() ? 'Take the roof off' : 'Put the roof back';
  });

  const word = stage.querySelector('.space p');
  try {
    const [three, data] = await Promise.all([import(here + 'three.js'), read(new URL(box.dataset.model, document.baseURI))]);
    if (closed) return;
    model = view(three, data, stage.querySelector('.space'));
    word.textContent = '';
    stage.querySelectorAll('nav button').forEach(b => b.disabled = false);
  } catch (error) {
    console.error(error);
    word.textContent = 'The model could not open in this browser. The drawings on the page show the same archive.';
  }
}

// The full screen view: turn it, zoom in, take the roof off.
function view(T, parts, space) {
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
  const draw = () => { asked = 0; controls.update(); model.draw(); };
  const ask = () => { asked ||= requestAnimationFrame(draw); };
  controls.addEventListener('change', ask);
  model.onColour(ask);

  function reset() {
    const a = START.turn * Math.PI / 180, b = START.height * Math.PI / 180;
    const wide = Math.max(1, 1.4 / camera.aspect);
    const d = 46 * START.distance * wide;
    controls.target.set(0, 1.5, 0);
    camera.position.set(Math.sin(a) * Math.cos(b) * d, 1.5 + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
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
    roof() { groups.roof.visible = !groups.roof.visible; ask(); return groups.roof.visible; },
    end() {
      cancelAnimationFrame(asked);
      watchSize.disconnect();
      controls.dispose();
      model.end();
    },
  };
}
