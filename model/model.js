/* ------------------------------------------------------------
   THE 3D MODEL
   Opens when someone presses a button inside <div class="model">.
   Nothing is downloaded until then. The shape comes from the .bin
   file named in data-model, made from the Rhino file.
   three.js (the file beside this one) is the free library that draws it.
   ------------------------------------------------------------ */

/* ---------- Easy to change ---------- */
const START = { turn: 38, height: 32, distance: 1.08 };   // where you first stand: degrees around, degrees up, how far back
const LINES = { light: 0.85, dark: 0.75 };                // how strong the lines are, 0 to 1
const CLOSE = 9;                                          // the ribs, louvres and grating reach full strength from this many metres away, and fade further out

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
  const mode = document.querySelector('.mode');
  if (mode) stage.append(mode);          // the Light / Dark switch stays on screen here too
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
    if (mode) document.body.append(mode);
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
    model = build(three, data, stage.querySelector('.space'));
    word.textContent = '';
    stage.querySelectorAll('nav button').forEach(b => b.disabled = false);
  } catch (error) {
    console.error(error);
    word.textContent = 'The model could not open in this browser. The drawings on the page show the same archive.';
  }
}

// Downloads and unpacks the model.
async function read(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error('No model at ' + address);
  let bytes = await answer.arrayBuffer();
  const start = new Uint8Array(bytes, 0, 2);
  if (start[0] === 0x1f && start[1] === 0x8b) bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(bytes).getUint32(0, true);
  const parts = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
  const from = 4 + size;
  return parts.map(p => ({
    group: p.group, scale: p.scale, count: p.m[1],
    corners: new Int16Array(bytes, from + p.v[0], p.v[1]),
    faces: new (p.f[2] === 4 ? Uint32Array : Uint16Array)(bytes, from + p.f[0], p.f[1]),
    edges: new Int16Array(bytes, from + p.e[0], p.e[1]),
    places: new Float32Array(bytes, from + p.m[0], p.m[1] * 12),
  }));
}

function build(T, parts, space) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D model you can turn with the arrow keys');
  space.prepend(canvas);

  const scene = new T.Scene(), all = new T.Group();
  all.rotation.x = -Math.PI / 2;           // Rhino's up is z, three.js's up is y
  scene.add(all);

  // Flat paper faces, a little darker on the sides that turn away, so the shape reads.
  const paper = { value: new T.Color() }, shade = { value: new T.Color() }, ink = { value: new T.Color() }, strength = { value: 1 };
  const face = (extra, more = {}) => new T.ShaderMaterial({
    uniforms: { paper, shade }, side: T.DoubleSide, ...more,
    vertexShader: `varying vec3 at; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform vec3 paper, shade; varying vec3 at;
      void main() { vec3 n = abs(normalize(cross(dFdx(at), dFdy(at)))); float dark = n.x * 0.55 + n.z * 1.0; gl_FragColor = vec4(mix(paper, shade, dark), ${extra}); }`,
  });
  // Lines sit a hair in front of their faces, or the two would flicker.
  const line = close => new T.ShaderMaterial({
    uniforms: { ink, strength, close: { value: close } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float close; varying float fade; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); fade = clamp(close / -p.z, 0.0, 1.0); p.xyz *= 1.0 - max(0.0004, 0.006 / max(0.3, -p.z)); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 ink; uniform float strength; varying float fade; void main() { gl_FragColor = vec4(ink, strength * fade); }`,
  });
  const solid = face('1.0'), glass = face('0.25', { transparent: true, depthWrite: false }), dark = line(1000), soft = line(CLOSE);

  const groups = {}, edges = {};
  for (const p of parts) {
    const group = groups[p.group] ??= all.add(new T.Group()).children.at(-1);
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(Float32Array.from(p.corners, v => v / 32767 * p.scale), 3));
    shape.setIndex(new T.BufferAttribute(p.faces, 1));
    const mesh = new T.InstancedMesh(shape, p.group === 'glass' ? glass : solid, p.count);
    const list = edges[p.group] ??= [];
    const place = new T.Matrix4(), spot = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      const m = p.places.subarray(i * 12, i * 12 + 12);
      mesh.setMatrixAt(i, place.set(...m, 0, 0, 0, 1));
      for (let j = 0; j < p.edges.length; j += 3) {
        spot.fromArray(p.edges, j).multiplyScalar(p.scale / 32767).applyMatrix4(place);
        list.push(spot.x, spot.y, spot.z);
      }
    }
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  for (const name in edges) {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(new Float32Array(edges[name]), 3));
    const lines = new T.LineSegments(shape, ['grating', 'roof', 'louvres'].includes(name) ? soft : dark);
    lines.renderOrder = 1;
    groups[name].add(lines);
  }

  const camera = new T.PerspectiveCamera(24, 1, 0.5, 200);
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
  const draw = () => {
    asked = 0;
    controls.update();
    // Measures depth only around the building, so parts under the roof don't show through it from far away.
    const far = camera.position.length();
    camera.near = Math.max(0.3, far - 16);
    camera.far = far + 16;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const ask = () => { asked ||= requestAnimationFrame(draw); };
  controls.addEventListener('change', ask);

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
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!sized) { sized = true; reset(); }
    draw();
  };

  const colour = () => {
    const night = document.documentElement.dataset.mode === 'dark';
    paper.value.setStyle(night ? '#262626' : '#ffffff', '');
    shade.value.setStyle(night ? '#181818' : '#e4e4e4', '');
    ink.value.setStyle(night ? '#ededed' : '#141414', '');
    strength.value = night ? LINES.dark : LINES.light;
    ask();
  };
  colour();
  const watchMode = new MutationObserver(colour);
  watchMode.observe(document.documentElement, { attributeFilter: ['data-mode'] });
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
      watchMode.disconnect();
      watchSize.disconnect();
      controls.dispose();
      scene.traverse(o => { o.geometry?.dispose(); o.dispose?.(); });
      [solid, glass, dark, soft].forEach(m => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
