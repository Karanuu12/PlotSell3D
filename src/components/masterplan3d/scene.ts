// Framework-free 3D masterplan. Plot data (status, area, recommended) is passed in; geometry comes from the drawing.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import layout from '@/data/layout3d.json';
import { buildSurroundings, SPOTS } from './scenery';

type Pt = [number, number];
type Dir = 'N' | 'S' | 'E' | 'W';
interface PlotGeo { n: number; poly: Pt[]; c: Pt; front: Dir; sides: Record<string, [string, number]> }
const D = layout as unknown as { plots: PlotGeo[]; roads: Pt[][]; main: Pt[]; open: Pt[]; mseb: Pt[]; amenities: { id: number; poly: Pt[] }[] };
const VEC: Record<Dir, Pt> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

export type View = 'above' | 'road' | 'top';
export interface PlotState { status: string; recommended: boolean }
export interface SceneState { plots: PlotState[]; selectedId: string | null; filterIds: string[] | null; recOnly: boolean }
export interface SceneHandlers {
  onTap: (id: string | null) => void;
  onInteract: () => void;
  onCaption: (text: string) => void;
  onTourEnd: () => void;
}
export type Scene3D = ReturnType<typeof createScene>;

const CAMERA_KEY = 'plotsell-camera';
const plotId = (n: number) => `plot-${String(n).padStart(3, '0')}`;
const centroid = (q: Pt[]) => q.reduce<Pt>((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]);
const amenityKey = (i: number) => `amenity-0${i}`;

export function createScene(canvas: HTMLCanvasElement, labelBox: HTMLElement, needle: () => HTMLElement | null, on: SceneHandlers) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const font = getComputedStyle(document.body).fontFamily;
  const abort = new AbortController();
  const signal = abort.signal;
  let dirty = 3, raf = 0, disposed = false;
  scene.userData.changed = () => { dirty = 3; };

  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  scene.add(hemi, sun);

  const picks: THREE.Object3D[] = [];
  const garden = buildSurroundings(scene, layout, renderer);
  garden.userData = { id: 'open-space' };
  picks.push(garden);

  const mat = (c: number) => new THREE.MeshLambertMaterial({ color: c });
  const shape = (q: Pt[]) => new THREE.Shape(q.map(([x, z]) => new THREE.Vector2(x, -z)));
  function slab(poly: Pt[], h: number, y: number, color: number) {
    const g = new THREE.ExtrudeGeometry(shape(poly), { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat(color));
    m.position.y = y; scene.add(m); return m;
  }
  function outline(poly: Pt[], y: number, color: number) {
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poly.map(([x, z]) => new THREE.Vector3(x, y, z))), new THREE.LineBasicMaterial({ color }));
    scene.add(l); return l;
  }
  function text(t: string, x: number, z: number, w: number, h: number, { color = '#211f1b', rot = Math.PI / 2, y = 1, size = 62 } = {}) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round((256 * h) / w);
    const k = c.getContext('2d')!;
    k.fillStyle = color; k.textAlign = 'center'; k.textBaseline = 'middle';
    const lines = t.split('\n');
    let fs = Math.min((size * c.height) / 128, (c.height / lines.length) * 0.8);
    k.font = `600 ${fs}px ${font}`;
    const max = Math.max(...lines.map(l => k.measureText(l).width));
    if (max > 240) { fs *= 240 / max; k.font = `600 ${fs}px ${font}`; }
    lines.forEach((l, i) => k.fillText(l, 128, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
    const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4; tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); scene.add(m); return m;
  }

  /* roads */
  D.roads.forEach(q => slab(q, 0.2, 0, 0x4a4741));
  slab(D.main, 0.2, 0, 0x3d3b36);
  const P = D.plots;
  const xs = (a: number, b: number) => P.slice(a - 1, b).flatMap(p => p.poly.map(v => v[0]));
  const zs = (a: number, b: number) => P.slice(a - 1, b).flatMap(p => p.poly.map(v => v[1]));
  const top = Math.min(...zs(1, 72)), low = Math.max(...zs(1, 72)), rz = low + 4.5;
  const dash = (x1: number, z1: number, x2: number, z2: number) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, 0.32, z1), new THREE.Vector3(x2, 0.32, z2)]), new THREE.LineDashedMaterial({ color: 0xe8e0cc, dashSize: 3, gapSize: 3 }));
    l.computeLineDistances(); scene.add(l);
  };
  ([[1, 5, -1, 12], [10, 6, 1, 9], [20, 16, 1, 9], [30, 26, 1, 9], [40, 36, 1, 9], [50, 46, 1, 9], [60, 56, 1, 12], [72, 69, 1, 9]] as const).forEach(([a, b, s, w]) => {
    const all = xs(Math.min(a, b), Math.max(a, b));
    const x = s < 0 ? Math.min(...all) - w / 2 : Math.max(...all) + w / 2;
    dash(x, top + 2, x, low);
    text(`${w} M ROAD`, x + 2.4, (top + low) / 2, 22, 3, { color: '#f2ecdd' });
  });
  dash(Math.min(...xs(1, 72)) - 12, rz, Math.max(...xs(1, 72)) + 9, rz);
  text('9 M ROAD', (Math.min(...xs(1, 103)) + Math.max(...xs(1, 72))) / 2, rz + 2.2, 26, 3.2, { color: '#f2ecdd', rot: 0 });
  const mc = centroid(D.main);
  text('18 M ROAD', mc[0], mc[1], 34, 6, { color: '#f2ecdd', rot: Math.atan2(D.main[0][1] - D.main[3][1], D.main[3][0] - D.main[0][0]) });

  /* plots */
  const plots = P.map(p => {
    const mesh = slab(p.poly, 0.5, 0, 0x8cab55);
    mesh.userData = { id: plotId(p.n) }; picks.push(mesh);
    const edge = outline(p.poly, 0.56, 0xf1ecdd);
    const px = p.poly.map(v => v[0]), pz = p.poly.map(v => v[1]);
    const w = Math.max(...px) - Math.min(...px), d = Math.max(...pz) - Math.min(...pz);
    const label = text(String(p.n), p.c[0], p.c[1], Math.min(d, 7) * 0.95, Math.min(w, 8) * 0.7, { y: 0.66, size: 80 });
    // red diagonal stripes for booked plots
    const flat = new THREE.ShapeGeometry(shape(p.poly)); flat.rotateX(-Math.PI / 2);
    const uv = flat.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 5);
    const stripes = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: stripeTexture(), transparent: true, depthWrite: false }));
    stripes.position.y = 0.53; scene.add(stripes);
    // pulsing ring for recommended plots
    const inner = p.poly.map(([x, z]) => [p.c[0] + (x - p.c[0]) * 0.82, p.c[1] + (z - p.c[1]) * 0.82] as Pt);
    const ringShape = shape(p.poly); ringShape.holes.push(new THREE.Path(inner.map(([x, z]) => new THREE.Vector2(x, -z))));
    const rg = new THREE.ShapeGeometry(ringShape); rg.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xff7600, transparent: true, side: THREE.DoubleSide }));
    ring.position.y = 0.6; scene.add(ring);
    return { p, mesh, edge, label, stripes, ring };
  });
  function stripeTexture() {
    if (scene.userData.stripe) return scene.userData.stripe as THREE.Texture;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const k = c.getContext('2d')!; k.strokeStyle = 'rgba(205,28,28,.9)'; k.lineWidth = 11;
    for (let i = -64; i <= 128; i += 32) { k.beginPath(); k.moveTo(i, 64); k.lineTo(i + 64, 0); k.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return (scene.userData.stripe = t) as THREE.Texture;
  }

  /* shared spaces */
  D.amenities.forEach(a => {
    const m = slab(a.poly, 0.35, 0, 0x7d9a52); m.userData = { id: amenityKey(a.id) }; picks.push(m);
    outline(a.poly, 0.42, 0xff7600);
    const c = centroid(a.poly);
    text(`AMENITY ${a.id}\nCOMMERCIAL`, c[0], c[1], 20, 9, { y: 0.5 });
  });
  slab(D.mseb, 3, 0, 0x8b8a85);

  /* boundary trees and street lamps */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees: Pt[] = [];
  const x0 = Math.min(...xs(1, 103)), x1 = Math.max(...D.open.map(v => v[0])), bot = Math.max(...zs(73, 103));
  for (let x = x0 - 10; x < x1 - 6; x += 7 + rnd() * 4) { trees.push([x, top - 7 - rnd() * 3 + (x - x0) * 0.016]); trees.push([x, bot + 7 + rnd() * 3]); }
  for (let z = top - 4; z < bot + 4; z += 7 + rnd() * 4) trees.push([x0 - 20 - rnd() * 4, z]);
  const o = new THREE.Object3D();
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2, 1), mat(0xffffff), trees.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 5), mat(0x6e5a45), trees.length);
  trees.forEach(([x, z], i) => {
    const k = 0.7 + rnd() * 0.55; o.scale.setScalar(k); o.position.set(x, 3.4 * k, z); o.updateMatrix();
    crown.setMatrixAt(i, o.matrix); crown.setColorAt(i, new THREE.Color([0x5d7449, 0x6f8552, 0x4f6842, 0x8a9460][i % 4]));
    o.position.y = 1.2 * k; o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
  });
  scene.add(crown, trunk);
  const lampAt: Pt[] = [];
  for (let x = x0; x < Math.max(...xs(1, 72)); x += 22) lampAt.push([x, rz - 4]);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 5), mat(0x55524c), lampAt.length);
  const lampMat = new THREE.MeshBasicMaterial();
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 8), lampMat, lampAt.length);
  lampAt.forEach(([x, z], i) => { o.scale.setScalar(1); o.position.set(x, 2.5, z); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); o.position.y = 5.2; o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); });
  scene.add(pole, lamps);

  /* sample homes, to show scale */
  const homes = new THREE.Group();
  const windowMat = new THREE.MeshBasicMaterial();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const body = new THREE.InstancedMesh(unit, mat(0xffffff), P.length), roof = new THREE.InstancedMesh(unit, mat(0x9a6b4f), P.length), win = new THREE.InstancedMesh(unit, windowMat, P.length);
  P.forEach((p, i) => {
    const px = p.poly.map(v => v[0]), pz = p.poly.map(v => v[1]);
    const w = (Math.max(...px) - Math.min(...px)) * 0.7, d = (Math.max(...pz) - Math.min(...pz)) * 0.82, h = i % 3 ? 6.2 : 4;
    const [fx, fz] = VEC[p.front];
    const put = (m: THREE.InstancedMesh, sx: number, sy: number, sz: number, x: number, y: number, z: number) => { o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
    put(body, w, h, d, p.c[0], h / 2 + 0.5, p.c[1]); body.setColorAt(i, new THREE.Color([0xf4efe4, 0xe9dfcc, 0xfbfaf6, 0xddd3c2][i % 4]));
    put(roof, w * 1.04, 0.4, d * 1.04, p.c[0], h + 0.7, p.c[1]);
    put(win, fx ? 0.15 : w * 0.5, 1.4, fz ? 0.15 : d * 0.5, p.c[0] + (fx * w) / 2, 2.4, p.c[1] + (fz * d) / 2);
  });
  homes.add(body, roof, win); homes.visible = false; scene.add(homes);

  /* state */
  let state: SceneState = { plots: [], selectedId: null, filterIds: null, recOnly: false };
  let view: View = 'above';
  let touring = false, tourTimer = 0, framed: string | null = null;
  let fly: { p0: THREE.Vector3; t0: THREE.Vector3; p: THREE.Vector3; t: THREE.Vector3; s: number; ms: number } | null = null;
  const selected = () => (state.selectedId?.startsWith('plot-') ? plots[Number(state.selectedId.slice(5)) - 1] : undefined);

  function paint() {
    const sel = selected();
    const match = state.filterIds ? new Set(state.filterIds) : null;
    plots.forEach(({ p, mesh, edge, label, stripes, ring }, i) => {
      const s = state.plots[i] ?? { status: 'available', recommended: false };
      const isSel = sel?.p.n === p.n;
      const booked = s.status === 'reserved', free = s.status === 'available';
      const inFilter = !match || match.has(plotId(p.n));
      const color = (mesh.material as THREE.MeshLambertMaterial).color;
      color.set(isSel ? 0xf7c35f : !free ? 0x9a958c : s.recommended ? 0xd9d06a : 0x8cab55);
      if (!isSel && sel) color.multiplyScalar(0.6);
      if (!inFilter && !isSel) color.multiplyScalar(0.45);
      mesh.position.y = isSel ? 0.35 : 0;
      (edge.material as THREE.LineBasicMaterial).color.set(isSel ? 0xffffff : 0xf1ecdd);
      label.position.y = isSel ? 1.02 : 0.66;
      label.visible = !homes.visible;
      stripes.visible = booked && !isSel && !homes.visible;
      ring.visible = s.recommended && free && !isSel && !homes.visible && inFilter;
    });
    dirty = 3;
  }

  /* camera */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.6; controls.zoomSpeed = 1.1;
  controls.screenSpacePanning = false; controls.minPolarAngle = 0.05; controls.maxPolarAngle = 1.38;
  controls.minDistance = 14; controls.maxDistance = 800; controls.autoRotateSpeed = 2;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.addEventListener('change', () => {
    dirty = 3;
    const t = controls.target;
    const x = THREE.MathUtils.clamp(t.x, -230, 230), z = THREE.MathUtils.clamp(t.z, -100, 100);
    camera.position.x += x - t.x; camera.position.z += z - t.z; t.x = x; t.z = z;
  });
  controls.addEventListener('start', () => { fly = null; stopTour(); });

  function go(pos: number[], target: number[], instant = false, ms = 900) {
    const p = new THREE.Vector3(...(pos as [number, number, number])), t = new THREE.Vector3(...(target as [number, number, number]));
    if (instant || reduced.matches) { camera.position.copy(p); controls.target.copy(t); controls.update(); fly = null; }
    else fly = { p0: camera.position.clone(), t0: controls.target.clone(), p, t, s: performance.now(), ms };
    dirty = 3;
  }
  function overview(instant = false) {
    // On portrait screens the camera stands east, so the long side of the layout runs up the phone.
    const wide = canvas.clientWidth > canvas.clientHeight;
    const pts = [...P.flatMap(p => p.poly), ...D.open, ...D.amenities.flatMap(a => a.poly)];
    const dir = (wide ? new THREE.Vector3(0, 0.82, 0.57) : new THREE.Vector3(0.62, 0.78, 0)).normalize();
    const tg = new THREE.Vector3(wide ? 0 : 14, 0, 0);
    const cam = camera.clone(), v = new THREE.Vector3();
    let dist = 80;
    for (; dist < 1000; dist += 6) {
      cam.position.copy(tg).addScaledVector(dir, dist); cam.lookAt(tg); cam.updateMatrixWorld();
      if (pts.every(([x, z]) => { v.set(x, 0, z).project(cam); return Math.abs(v.x) < 0.96 && v.y < 0.62 && v.y > -0.66; })) break;
    }
    go(tg.clone().addScaledVector(dir, dist).toArray(), tg.toArray(), instant);
  }
  // Opening view: close and angled on phones so numbers are readable.
  function home(instant = false) {
    if (canvas.clientWidth > canvas.clientHeight) return overview(instant);
    go([-25, 112, 88], [-92, 0, -6], instant);
  }
  function frame(instant = false) {
    const sel = selected(); if (!sel) return;
    const [cx, cz] = sel.p.c, [fx, fz] = VEC[sel.p.front];
    const pos = view === 'road' ? [cx + fx * 40, 18, cz + fz * 40] : view === 'top' ? [cx + fx * 2, 118, cz + fz * 2] : [cx + fx * 58, 74, cz + fz * 58];
    const dist = Math.hypot(pos[0] - cx, pos[1], pos[2] - cz);
    const p = new THREE.Vector3(...(pos as [number, number, number])), t = new THREE.Vector3(cx, 0, cz);
    // Shift so the plot sits in the area left clear by the panel: above it in portrait, left of it in landscape.
    const forward = t.clone().sub(p).normalize(), right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, forward);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const portrait = canvas.clientHeight > canvas.clientWidth;
    const shift = portrait ? up.multiplyScalar(-dist * tan * 0.36) : right.multiplyScalar(dist * tan * camera.aspect * 0.32);
    go(p.add(shift).toArray(), t.add(shift).toArray(), instant);
  }

  /* tap, double tap, press-and-hold, two-finger twist */
  const ray = new THREE.Raycaster();
  const ndc = (clientX: number, clientY: number) => { const b = canvas.getBoundingClientRect(); return new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, -((clientY - b.top) / b.height) * 2 + 1); };
  function hitAt(clientX: number, clientY: number): string | null {
    camera.updateMatrixWorld(); ray.setFromCamera(ndc(clientX, clientY), camera);
    return (ray.intersectObjects(picks, false)[0]?.object.userData.id as string) ?? null;
  }
  function zoomTo(x: number, y: number) {
    ray.setFromCamera(ndc(x, y), camera);
    const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (p) go(p.clone().lerp(camera.position, 0.5).toArray(), p.toArray());
  }
  const UP = new THREE.Vector3(0, 1, 0);
  const touches = new Map<number, Pt>();
  let down: { x: number; y: number } | null = null, multi = false, hold = 0, angle: number | null = null, lastTap = 0;
  const release = () => { window.clearTimeout(hold); controls.autoRotate = false; };
  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  canvas.addEventListener('pointerdown', e => {
    touches.set(e.pointerId, [e.clientX, e.clientY]); release(); angle = null;
    if (touches.size > 1) { multi = true; return; }
    multi = false; down = { x: e.clientX, y: e.clientY };
    hold = window.setTimeout(() => { if (touches.size === 1 && !multi) { controls.autoRotate = true; down = null; on.onInteract(); } }, 500);
  }, { signal });
  window.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { release(); down = null; on.onInteract(); }
    if (touches.size === 2) {
      const [a, b] = [...touches.values()], n = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (angle !== null) { const d = Math.atan2(Math.sin(n - angle), Math.cos(n - angle)); camera.position.sub(controls.target).applyAxisAngle(UP, d).add(controls.target); dirty = 3; }
      angle = n;
    }
  }, { signal });
  const end = (e: PointerEvent) => {
    if (!touches.delete(e.pointerId)) return;
    release(); angle = null;
    if (e.type === 'pointercancel' || multi || !down) { if (multi) on.onInteract(); return; }
    down = null;
    const now = performance.now();
    // The first tap acts at once (no waiting for a possible double tap); a quick second tap on empty ground zooms.
    const hit = hitAt(e.clientX, e.clientY);
    if (now - lastTap < 300 && !hit) { lastTap = 0; zoomTo(e.clientX, e.clientY); return; }
    lastTap = now; on.onTap(hit);
  };
  window.addEventListener('pointerup', end, { signal });
  window.addEventListener('pointercancel', end, { signal });

  /* light */
  function setEvening(evening: boolean) {
    const sky = evening ? 0x2b2a3a : 0xd9d3c6;
    scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 520, 1300);
    hemi.color.set(evening ? 0x6d6f9c : 0xfffaf0); hemi.groundColor.set(evening ? 0x2a2420 : 0x8b8266); hemi.intensity = evening ? 2 : 2.2;
    sun.color.set(evening ? 0xff9a5c : 0xfff1d6); sun.intensity = evening ? 1.6 : 1.4; sun.position.set(evening ? -160 : 80, evening ? 45 : 140, 90);
    lampMat.color.set(evening ? 0xffd58a : 0xe9e4d8); windowMat.color.set(evening ? 0xffc870 : 0x596670);
    dirty = 3;
  }

  /* guided tour */
  function startTour(captions: string[]) {
    touring = true;
    const oc = centroid(D.open);
    const stops: [number[], number[]][] = [
      [[230, 130, 90], [60, 0, 0]], [[oc[0] + 75, 45, oc[1] + 55], [oc[0], 0, oc[1]]], [[oc[0] - 55, 28, oc[1] + 22], [oc[0] + 8, 0, oc[1]]],
      [[60, 60, 95], [30, 0, 0]], [[-40, 40, 85], [-70, 0, 0]], [[-95, 70, 75], [-140, 0, 0]]];
    let i = 0;
    const step = () => {
      if (i >= stops.length) { stopTour(); home(); return; }
      go(stops[i][0], stops[i][1], false, 2600); on.onCaption(captions[i] ?? ''); i++;
      tourTimer = window.setTimeout(step, 4200);
    };
    step();
  }
  function stopTour() {
    if (!touring) return;
    touring = false; window.clearTimeout(tourTimer); fly = null; on.onCaption(''); on.onTourEnd();
  }

  /* side labels around the selected plot */
  const labels = Array.from({ length: 4 }, () => { const el = document.createElement('div'); el.hidden = true; labelBox.appendChild(el); return el; });
  function drawLabels() {
    const sel = selected();
    const front = sel?.p.front;
    const names: Record<Dir, [string, Dir][]> = {
      N: [['Front', 'N'], ['Back', 'S'], ['Left', 'E'], ['Right', 'W']], S: [['Front', 'S'], ['Back', 'N'], ['Left', 'W'], ['Right', 'E']],
      E: [['Front', 'E'], ['Back', 'W'], ['Left', 'S'], ['Right', 'N']], W: [['Front', 'W'], ['Back', 'E'], ['Left', 'N'], ['Right', 'S']],
    };
    const v = new THREE.Vector3(), W = canvas.clientWidth, H = canvas.clientHeight;
    labels.forEach((el, i) => {
      el.hidden = true;
      if (!sel || !front || fly) return;
      const [name, dir] = names[front][i], side = sel.p.sides[dir]; if (!side) return;
      const [dx, dz] = VEC[dir], x = sel.p.poly.map(q => q[0]), z = sel.p.poly.map(q => q[1]);
      v.set(sel.p.c[0] + dx * ((Math.max(...x) - Math.min(...x)) / 2 + 3), 1, sel.p.c[1] + dz * ((Math.max(...z) - Math.min(...z)) / 2 + 3)).project(camera);
      const px = ((v.x + 1) / 2) * W, py = ((1 - v.y) / 2) * H;
      const maxY = H > W ? H * 0.46 : H - 24, maxX = H > W ? W - 8 : W * 0.63;
      if (v.z >= 1 || py < 90 || py > maxY || px < 0 || px > maxX) return;
      el.hidden = false; el.className = `plot-side${name === 'Front' ? ' front' : ''}`;
      el.style.left = `${Math.min(maxX - 50, Math.max(58, px))}px`; el.style.top = `${py}px`;
      el.textContent = `${name}: ${side[0]} · ${(side[1] * 3.28084).toFixed(1)} ft`;
    });
  }

  let started = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = 3;
  }
  const ro = new ResizeObserver(() => { resize(); if (!started) return; if (selected()) frame(true); else home(true); });

  function save() { if (started && !touring) try { sessionStorage.setItem(CAMERA_KEY, JSON.stringify([camera.position.toArray(), controls.target.toArray()])); } catch {} }

  let lastPulse = 0;
  function loop(now = 0) {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    if (fly) {
      const k = Math.min(1, (now - fly.s) / fly.ms), e = Math.max(0, k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
      camera.position.lerpVectors(fly.p0, fly.p, e); controls.target.lerpVectors(fly.t0, fly.t, e);
      if (k >= 1) fly = null; dirty = 3;
    }
    controls.update();
    if (controls.autoRotate) dirty = 3;
    const n = needle(); if (n) n.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`;
    const pulse = !reduced.matches && now - lastPulse > 66;
    if (dirty <= 0 && !pulse) return;
    if (pulse) {
      lastPulse = now;
      const a = 0.55 + 0.45 * Math.sin(now / 320);
      plots.forEach(x => { (x.ring.material as THREE.MeshBasicMaterial).opacity = state.recOnly ? Math.max(a, 0.8) : a; });
    }
    dirty--; renderer.render(scene, camera); drawLabels();
  }

  setEvening(false);
  resize();
  ro.observe(canvas);
  let restored = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem(CAMERA_KEY) || 'null');
    if (saved) { go(saved[0], saved[1], true); restored = true; }
  } catch {}
  if (!restored) home(true);
  loop();

  const project = (x: number, z: number) => {
    camera.updateMatrixWorld();
    const v = new THREE.Vector3(x, 0.5, z).project(camera), b = canvas.getBoundingClientRect();
    return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height };
  };

  return {
    update(next: SceneState) {
      const changed = next.selectedId !== framed;
      state = next; paint();
      if (changed) {
        stopTour(); framed = next.selectedId; view = 'above';
        // A restored camera is kept when returning from a plot page.
        if (selected() && !(restored && !started)) frame();
      }
      started = true;
    },
    setView(v: View) { view = v; frame(); },
    setHomes(on_: boolean) { homes.visible = on_; paint(); },
    setEvening,
    startTour, stopTour,
    reset() { stopTour(); home(); },
    overview(instant = false) { stopTour(); overview(instant); },
    faceNorth() { const d = camera.position.distanceTo(controls.target), t = controls.target; go([t.x, d * 0.72, t.z + d * 0.69], t.toArray()); },
    garden(id: string) {
      stopTour();
      const s = SPOTS.find(q => q.id === id);
      if (s) go([s.at[0] - 5, 40, s.at[1] + 40], [s.at[0], 0, s.at[1] + 6]);
      else { const c = centroid(D.open); go([c[0] - 85, 95, c[1] + 55], [c[0] - 6, 0, c[1] + 6]); }
    },
    hitAt,
    screenPointForPlot(id: string) { const p = P[Number(id.slice(5)) - 1]; return p ? project(p.c[0], p.c[1]) : { x: 0, y: 0 }; },
    screenPointForAmenity(id: string) {
      const a = D.amenities.find(q => amenityKey(q.id) === id);
      const c = centroid(a ? a.poly : D.open);
      return project(c[0], c[1]);
    },
    dispose() {
      save(); disposed = true; cancelAnimationFrame(raf); window.clearTimeout(tourTimer); window.clearTimeout(hold);
      abort.abort(); ro.disconnect(); controls.dispose(); labels.forEach(l => l.remove());
      scene.traverse(obj => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        ([] as THREE.Material[]).concat(m.material ?? []).forEach(x => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); });
      });
      renderer.dispose();
    },
  };
}
