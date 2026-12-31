/* ------------------------------------------------------------
   HOW THE 3D MODEL IS DRAWN
   Used by model.js (the full screen view) and apart.js (the one
   that comes apart as you scroll).
   ------------------------------------------------------------ */

/* ---------- Easy to change ---------- */
const LINES = { light: 0.85, dark: 0.75 };                // how strong the lines are, 0 to 1
const CLOSE = 9;                                          // the ribs, louvres and grating reach full strength from this many metres away, and fade further out

const kept = {};

// Downloads and unpacks the model, once.
export const read = address => kept[address] ??= unpack(address).catch(error => { delete kept[address]; throw error; });

async function unpack(address) {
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

// Draws the model inside space, as white faces with thin lines.
export function build(T, parts, space) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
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
    const mesh = new T.InstancedMesh(shape, p.group.startsWith('glass') ? glass : solid, p.count);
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
    const lines = new T.LineSegments(shape, /^(grating|roof|louvres)/.test(name) ? soft : dark);
    lines.renderOrder = 1;
    lines.frustumCulled = false;
    groups[name].add(lines);
    const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];     // the box around each layer, used to keep it in view
    edges[name].forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
    groups[name].userData = { low, high };
  }

  let changed = () => {};
  const colour = () => {
    const night = document.documentElement.dataset.mode === 'dark';
    paper.value.setStyle(night ? '#262626' : '#ffffff', '');
    shade.value.setStyle(night ? '#181818' : '#e4e4e4', '');
    ink.value.setStyle(night ? '#ededed' : '#141414', '');
    strength.value = night ? LINES.dark : LINES.light;
    changed();
  };
  colour();
  const watchMode = new MutationObserver(colour);
  watchMode.observe(document.documentElement, { attributeFilter: ['data-mode'] });

  const camera = new T.PerspectiveCamera(24, 1, 0.5, 200);
  return {
    canvas, camera, groups,
    onColour(action) { changed = action; },
    size(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    draw(reach = 16) {
      // Measures depth only around the building, so parts under the roof don't show through it from far away.
      const far = camera.position.length();
      camera.near = Math.max(0.3, far - reach);
      camera.far = far + reach;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    end() {
      watchMode.disconnect();
      scene.traverse(o => { o.geometry?.dispose(); o.dispose?.(); });
      [solid, glass, dark, soft].forEach(m => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
