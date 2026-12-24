import * as THREE from 'three';

/* ------------------------------------------------------------------
   Esri World Imagery ground layer.

   Tiles are laid out in true geographic space around the layout anchor
   (config.site = lat/lng of layout origin 0,0; -z is north). Three
   resolution bands are stacked so tiles stay sharp near the site and get
   softer further out, and the whole band is fogged into the sky so no
   tile edge or blank area is ever visible.

   config.align nudges the imagery under the layout. Tune it with ?align
   and paste the copied values back into config.js.
------------------------------------------------------------------ */

const TILE = 256;
const D2R = Math.PI / 180;
const LEGACY = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const KEYED = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile';

// [zoom, padding beyond layout bbox in metres, height, render order]
const BANDS = [
  { z: 13, pad: 8000, y: -0.16, order: 1 },
  { z: 15, pad: 2600, y: -0.14, order: 2 },
  { z: 17, pad: 700, y: -0.12, order: 3 },
];

const mpdLat = phi => 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi) - 0.0023 * Math.cos(6 * phi);
const mpdLng = phi => 111412.84 * Math.cos(phi) - 93.5 * Math.cos(3 * phi) + 0.118 * Math.cos(5 * phi);

const tileLngRange = (z, x) => [x / 2 ** z * 360 - 180, (x + 1) / 2 ** z * 360 - 180];
function tileLatRange(z, y) {
  const f = t => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / 2 ** z))) * 180 / Math.PI;
  return [f(y), f(y + 1)]; // [north, south]
}
function tileOf(z, lat, lng) {
  const n = 2 ** z;
  const x = Math.floor((lng + 180) / 360 * n);
  const y = Math.floor((1 - Math.log(Math.tan(lat * D2R) + 1 / Math.cos(lat * D2R)) / Math.PI) / 2 * n);
  return [x, y];
}

export function createImagery({ scene, renderer, site, align, bbox, key, attribution }) {
  const group = new THREE.Group();
  scene.add(group);

  const mLat = mpdLat(site.lat * D2R);
  const mLng = mpdLng(site.lat * D2R);
  // world -> geography (layout origin sits on `site`, -z is north)
  const latAt = z => site.lat - z / mLat;
  const lngAt = x => site.lng + x / mLng;
  // geography -> world
  const zAt = lat => -(lat - site.lat) * mLat;
  const xAt = lng => (lng - site.lng) * mLng;

  const meshes = [];
  const queue = [];
  const stats = { total: 0, loaded: 0, failed: 0, done: false };
  let active = 0;
  let useKey = !!key;
  let warned = false;

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  function applyAlign() {
    group.position.set(align.x || 0, 0, align.z || 0);
    group.rotation.y = align.rot || 0;
    group.scale.setScalar(align.scale || 1);
  }
  applyAlign();

  function quadsFor(band) {
    const latN = latAt(bbox.z0) + band.pad / mLat;   // z0 = northern edge
    const latS = latAt(bbox.z1) - band.pad / mLat;   // z1 = southern edge
    const lngW = lngAt(bbox.x0) - band.pad / mLng;
    const lngE = lngAt(bbox.x1) + band.pad / mLng;
    const [tx0, ty0] = tileOf(band.z, latN, lngW);
    const [tx1, ty1] = tileOf(band.z, latS, lngE);
    const out = [];
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const [w, e] = tileLngRange(band.z, tx);
        const [n, s] = tileLatRange(band.z, ty);
        const x0 = xAt(w), x1 = xAt(e), z0 = zAt(n), z1 = zAt(s);
        out.push({
          z: band.z, tx, ty, y: band.y, order: band.order,
          cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
          w: Math.abs(x1 - x0), d: Math.abs(z1 - z0),
          dist: Math.hypot((x0 + x1) / 2 - bbox.cx, (z0 + z1) / 2 - bbox.cz),
        });
      }
    }
    return out;
  }

  function place(t) {
    return new Promise((res, rej) => {
      const url = useKey && key
        ? `${KEYED}/${t.z}/${t.ty}/${t.tx}?token=${encodeURIComponent(key)}`
        : `${LEGACY}/${t.z}/${t.ty}/${t.tx}`;
      loader.load(url, tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = aniso;
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        const mat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, opacity: 0, fog: true, toneMapped: false,
        });
        mat.userData.fade = 0;
        const g = new THREE.PlaneGeometry(t.w, t.d);
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, mat);
        m.position.set(t.cx, t.y, t.cz);
        m.renderOrder = t.order;
        m.frustumCulled = true;
        group.add(m);
        meshes.push(m);
        stats.loaded++;
        res();
      }, undefined, rej);
    });
  }

  async function run(t) {
    try {
      await place(t);
    } catch (err) {
      if (useKey && key) {
        // keyed endpoint rejected the token — fall back to the open endpoint
        useKey = false;
        if (!warned) { warned = true; console.warn('[imagery] keyed endpoint failed, falling back to services.arcgisonline.com'); }
        try { await place(t); return; } catch (_) { /* fall through */ }
      }
      stats.failed++;
      if (stats.failed === 1) console.warn('[imagery] tile failed, plain ground shows through:', err?.message || err);
    } finally {
      active--;
      pump();
    }
  }

  function pump() {
    while (active < 6 && queue.length) { active++; run(queue.shift()); }
    if (!active && !queue.length) stats.done = true;
  }

  // Build all three bands, then queue: nearest site tiles first, then the
  // wide bands (cheap, they fill the horizon), then everything else.
  const near = [], mid = [], far = [];
  for (const band of BANDS) {
    const q = quadsFor(band);
    stats.total += q.length;
    if (band.z === 17) near.push(...q);
    else if (band.z === 15) mid.push(...q);
    else far.push(...q);
  }
  near.sort((a, b) => a.dist - b.dist);
  queue.push(...near.slice(0, 6), ...far, ...mid, ...near.slice(6));
  pump();

  return {
    group,
    stats,
    applyAlign,
    getAlign: () => ({ ...align }),
    attribution,
    /** tint imagery for time of day */
    setTint(color) { for (const m of meshes) m.material.color.copy(color); },
    /** fade tiles in; returns true while anything is still animating */
    update(dt) {
      let animating = false;
      for (const m of meshes) {
        const mat = m.material;
        if (mat.userData.fade < 1) {
          mat.userData.fade = Math.min(1, mat.userData.fade + dt / 0.45);
          mat.opacity = mat.userData.fade;
          if (mat.userData.fade >= 1) { mat.transparent = false; mat.opacity = 1; }
          animating = true;
        }
      }
      return animating;
    },
  };
}
