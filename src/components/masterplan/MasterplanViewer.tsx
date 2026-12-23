'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { MANIFEST, PLOTS, PLOT_BY_ID, HIGHLIGHT, AMENITIES, AMENITY_BY_ID, formatAreaDual } from '@/config/project';
import { useStore } from '@/store/experience';
import { Spinner } from '@/components/ui/ui';

const W: number = MANIFEST.hero.width, H: number = MANIFEST.hero.height;
type Tf = { x: number; y: number; s: number; rot: number };
const rotPt = (x: number, y: number, rot: number) => rot === 90 ? [-y, x] : rot === 270 ? [y, -x] : [x, y];
const invRotPt = (x: number, y: number, rot: number) => rot === 90 ? [y, -x] : rot === 270 ? [-y, x] : [x, y];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const pointInPoly = (x: number, y: number, poly: [number, number][]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const TF_KEY = 'plotsell-tf';

export default function MasterplanViewer({ onSelectPlot, onSelectAmenity, onPlotOpenPhotos }: { onSelectPlot: (id: string) => void; onSelectAmenity?: (id: string) => void; onPlotOpenPhotos?: (id: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tf = useRef<Tf>({ x: 0, y: 0, s: 0.1, rot: 0 });
  const fitS = useRef(0.1);
  const idmap = useRef<{ data: Uint8Array; w: number; h: number; scale: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<any>({});
  const rafId = useRef<number | null>(null);
  const anim = useRef<number | null>(null);
  const savedBeforeSelect = useRef<Tf | null>(null);
  const prevActive = useRef<string | null>(null);

  const [scaleUi, setScaleUi] = useState(0.1);
  const scaleUiRef = useRef(0.1);
  // Throttle scaleUi state updates during wheel/pinch/animation frames: the chip counter-scale
  // only needs ~5% steps, so the viewer doesn't re-render ~150 overlay layers on every frame.
  const setScaleUiThrottled = useCallback((s: number, force = false) => {
    if (force || Math.abs(s - scaleUiRef.current) / (scaleUiRef.current || s) > 0.05) { scaleUiRef.current = s; setScaleUi(s); }
  }, []);
  const [ready, setReady] = useState(false);
  const [prevId, setPrevId] = useState<string | null>(null);

  const hoveredId = useStore(s => s.hoveredId), touchId = useStore(s => s.touchId),
    focusedId = useStore(s => s.focusedId), selectedId = useStore(s => s.selectedId);
  const filterIds = useStore(s => s.filterIds), recommendedIds = useStore(s => s.recommendedIds);
  const { setHovered, setTouch, setFocused, select } = useStore.getState();

  const activeId = hoveredId || touchId || focusedId || selectedId;
  const activePlot = activeId?.startsWith('plot-') ? PLOT_BY_ID.get(Number(activeId.replace('plot-', ''))) : null;
  const activeAmenity = activeId?.startsWith('amenity') || activeId === 'open-space' ? AMENITY_BY_ID.get(activeId) : null;
  const showRecommended = useStore(s => s.showRecommended);
  const recOnly = useStore(s => s.recOnly);

  const apply = useCallback(() => {
    const el = stageRef.current; if (!el) return;
    const t = tf.current;
    el.style.transform = `translate3d(${t.x}px,${t.y}px,0) rotate(${t.rot}deg) scale(${t.s})`;
  }, []);

  // Cover fit: the masterplan always fills the viewport — zooming out stops at full-screen,
  // and panning is clamped so no background ever shows around the image.
  const fitTransform = useCallback((cw: number, ch: number, rot: number): Tf => {
    const rw = rot % 180 === 0 ? W : H, rh = rot % 180 === 0 ? H : W;
    const s = Math.max(cw / rw, ch / rh);
    const [rcx, rcy] = rotPt(W / 2, H / 2, rot);
    return { x: cw / 2 - rcx * s, y: ch / 2 - rcy * s, s, rot };
  }, []);

  const clampTf = useCallback((t: Tf, cw: number, ch: number): Tf => {
    const s = clamp(t.s, fitS.current, fitS.current * 14);
    let { x, y } = t;
    const corners = [[0, 0], [W, 0], [0, H], [W, H]].map(([px, py]) => { const [rx, ry] = rotPt(px, py, t.rot); return [rx * s + x, ry * s + y]; });
    const minX = Math.min(...corners.map(c => c[0])), maxX = Math.max(...corners.map(c => c[0]));
    const minY = Math.min(...corners.map(c => c[1])), maxY = Math.max(...corners.map(c => c[1]));
    if (maxX - minX >= cw) { if (minX > 0) x -= minX; else if (maxX < cw) x += cw - maxX; }
    else x += (cw - (maxX - minX)) / 2 - minX;
    if (maxY - minY >= ch) { if (minY > 0) y -= minY; else if (maxY < ch) y += ch - maxY; }
    else y += (ch - (maxY - minY)) / 2 - minY;
    return { ...t, s, x, y };
  }, []);

  // Screen -> image coordinates (single shared transform model, used for render + hit-test).
  const toImage = useCallback((localX: number, localY: number) => {
    const t = tf.current;
    const [a, b] = invRotPt((localX - t.x) / t.s, (localY - t.y) / t.s, t.rot);
    return { x: a, y: b };
  }, []);
  const toScreen = useCallback((ix: number, iy: number) => {
    const t = tf.current; const [a, b] = rotPt(ix, iy, t.rot);
    return { x: a * t.s + t.x, y: b * t.s + t.y };
  }, []);

  const hitTest = useCallback((clientX: number, clientY: number): string | null => {
    const box = containerRef.current?.getBoundingClientRect(); const m = idmap.current;
    if (!box || !m) return null;
    const { x, y } = toImage(clientX - box.left, clientY - box.top);
    const mx = Math.floor(x / m.scale), my = Math.floor(y / m.scale);
    if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) return null;
    const idx = m.data[my * m.w + mx];
    if (idx) return `plot-${String(idx).padStart(3, '0')}`;
    for (const a of AMENITIES) if (a.polygon && pointInPoly(x, y, a.polygon)) return a.id;
    return null;
  }, [toImage]);

  const animateTo = useCallback((target: Tf, ms = 550) => {
    if (anim.current) cancelAnimationFrame(anim.current);
    const from = { ...tf.current }; const start = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now: number) => {
      const k = reduced ? 1 : clamp((now - start) / ms, 0, 1);
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      tf.current = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, s: from.s * Math.pow(target.s / from.s, e), rot: target.rot };
      apply(); setScaleUiThrottled(tf.current.s, k >= 1);
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [apply]);

  const focusBounds = useCallback((bounds: { width: number; height: number }, centroid: { x: number; y: number }, cw: number, ch: number) => {
    const rot = tf.current.rot;
    const [rx, ry] = rotPt(centroid.x, centroid.y, rot);
    const padScale = 2.4;
    // Selection zoom is capped at +60% beyond the full-screen fit.
    const sTarget = clamp(Math.min(cw / (bounds.width * padScale), ch / (bounds.height * padScale)), fitS.current, fitS.current * 1.6);
    // Centre the plot in the visible map area: above the bottom sheet (portrait) or left of the right panel (landscape).
    const portrait = ch > cw;
    const tx = portrait ? cw / 2 : cw * 0.325; // centre of the visible map area left of the right panel
    const ty = portrait ? ch * 0.28 : ch / 2;
    animateTo({ x: tx - rx * sTarget, y: ty - ry * sTarget, s: sTarget, rot }, 550);
  }, [animateTo]);

  const saveTf = useCallback(() => { try { sessionStorage.setItem(TF_KEY, JSON.stringify(tf.current)); } catch {} }, []);

  const selectPlot = useCallback((id: string | null, opts?: { focus?: boolean; navigate?: boolean }) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (id && !selectedId) savedBeforeSelect.current = { ...tf.current };
    select(id); setTouch(null); setHovered(null);
    if (id) {
      saveTf();
      const doFocus = opts?.focus !== false;
      if (doFocus && box) {
        if (id.startsWith('plot-')) { const p = PLOT_BY_ID.get(Number(id.replace('plot-', ''))); if (p) focusBounds(p.bounds, p.centroid, box.width, box.height); }
        else { const a = AMENITY_BY_ID.get(id); if (a?.bounds && a.centroid) focusBounds(a.bounds, a.centroid, box.width, box.height); }
      }
      if (opts?.navigate !== false) {
        if (id.startsWith('plot-')) onSelectPlot(id);
        else onSelectAmenity?.(id);
      }
    } else if (savedBeforeSelect.current) { animateTo(savedBeforeSelect.current, 450); savedBeforeSelect.current = null; }
  }, [select, selectedId, onSelectPlot, onSelectAmenity, focusBounds, animateTo, saveTf]);

  // Keep previous cutout briefly for crossfade.
  useEffect(() => {
    if (prevActive.current && prevActive.current !== activeId) setPrevId(prevActive.current);
    prevActive.current = activeId;
    if (prevId) { const t = setTimeout(() => setPrevId(null), 240); return () => clearTimeout(t); }
  }, [activeId, prevId]);

  // Init: fit + ResizeObserver + offline ID map (idle, after first paint).
  useEffect(() => {
    const el = containerRef.current!; const box = el.getBoundingClientRect();
    const portrait = box.height > box.width;
    const rot = portrait && Math.max(box.width / H, box.height / W) < Math.max(box.width / W, box.height / H) * 0.9 ? 90 : 0;
    const fit = fitTransform(box.width, box.height, rot);
    fitS.current = fit.s; tf.current = fit;
    let restoredTf = false;
    try { const saved = JSON.parse(sessionStorage.getItem(TF_KEY) || 'null'); if (saved && saved.s > 0) { tf.current = { ...saved, rot: saved.rot ?? rot }; restoredTf = true; } } catch {}
    apply(); setScaleUi(tf.current.s); setReady(true);
    let lastW = box.width, lastH = box.height;
    const ro = new ResizeObserver(() => {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || (b.width === lastW && b.height === lastH)) return;
      // Preserve the image point previously at the container centre.
      const old = tf.current; const cImg = toImage(lastW / 2, lastH / 2);
      const newFit = fitTransform(b.width, b.height, old.rot); fitS.current = newFit.s;
      const [rx, ry] = rotPt(cImg.x, cImg.y, old.rot);
      tf.current = { ...old, x: b.width / 2 - rx * old.s, y: b.height / 2 - ry * old.s };
      lastW = b.width; lastH = b.height;
      apply();
    });
    ro.observe(el);
    let cancelled = false;
    const loadMap = async () => {
      try {
        const res = await fetch(MANIFEST.idMap.url);
        const buf = new Uint8Array(await res.arrayBuffer());
        if (!cancelled) idmap.current = { data: buf, w: MANIFEST.idMap.width, h: MANIFEST.idMap.height, scale: MANIFEST.idMap.scale };
      } catch (e) { console.warn('ID map unavailable; plot list remains usable.', e); }
    };
    if ('requestIdleCallback' in window) (window as any).requestIdleCallback(loadMap, { timeout: 1200 });
    else setTimeout(loadMap, 800);
    // Prefetch recommended cutouts on idle (bounded, sequential) so hover/selection has no decode flash.
    const prefetchCutouts = async () => {
      for (const p of PLOTS.filter(x => x.recommended)) {
        if (cancelled) return;
        try { const im = new Image(); im.src = p.enhancedAsset; await im.decode?.(); } catch { /* ignore */ }
      }
    };
    if ('requestIdleCallback' in window) (window as any).requestIdleCallback(() => { void prefetchCutouts(); }, { timeout: 4000 });
    else setTimeout(() => { void prefetchCutouts(); }, 2500);
    // Deep link: ?plot=plot-024 (restore saved camera if returning from a plot page)
    const q = new URLSearchParams(location.search).get('plot');
    if (q && PLOT_BY_ID.has(Number(q.replace('plot-', '')))) setTimeout(() => selectPlot(q, { focus: !restoredTf, navigate: false }), 50);
    else if (restoredTf) { const sel = useStore.getState().selectedId; if (sel) setTouch(sel); }
    return () => { cancelled = true; ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Test/debug handle (used by Playwright to verify geometry at known points).
  useEffect(() => {
    (window as any).__plotsell3d = {
      hitAt: (cx: number, cy: number) => hitTest(cx, cy),
      screenPointForPlot: (id: string) => { const p = PLOT_BY_ID.get(Number(id.replace('plot-', ''))); const box = containerRef.current!.getBoundingClientRect(); const s = p ? toScreen(p.centroid.x, p.centroid.y) : { x: 0, y: 0 }; return { x: s.x + box.left, y: s.y + box.top }; },
      screenPointForAmenity: (id: string) => { const a = AMENITY_BY_ID.get(id); const box = containerRef.current!.getBoundingClientRect(); const s = a?.centroid ? toScreen(a.centroid.x, a.centroid.y) : { x: 0, y: 0 }; return { x: s.x + box.left, y: s.y + box.top }; },
      selectPlot: (id: string) => selectPlot(id), getTransform: () => ({ ...tf.current }), idMapReady: () => !!idmap.current,
    };
  }, [hitTest, toScreen, selectPlot]);

  const localPt = (e: React.PointerEvent) => { const b = containerRef.current!.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };

  const scheduleHover = (e: React.PointerEvent) => {
    if (rafId.current) return;
    const { clientX, clientY } = e;
    rafId.current = requestAnimationFrame(() => { rafId.current = null; setHovered(hitTest(clientX, clientY)); });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, localPt(e));
    const g: any = gesture.current;
    if (pointers.current.size === 2) { // pinch begins: cancel tap/long-press
      g.mode = 'pinch';
      const [a, b] = [...pointers.current.values()];
      g.pinchDist = Math.hypot(a.x - b.x, a.y - b.y); g.pinchScale = tf.current.s;
      g.pinchImg = toImage((a.x + b.x) / 2, (a.y + b.y) / 2);
      if (g.timer) clearTimeout(g.timer);
      return;
    }
    g.mode = 'pending'; g.startX = e.clientX; g.startY = e.clientY; g.startTf = { ...tf.current }; g.lastX = e.clientX; g.lastY = e.clientY;
    g.hit = hitTest(e.clientX, e.clientY); g.pointerType = e.pointerType; g.startT = performance.now();
    if (e.pointerType !== 'mouse') {
      g.timer = setTimeout(() => {
        if (gesture.current.mode === 'pending') { gesture.current.mode = 'explore'; setTouch(gesture.current.hit); }
      }, HIGHLIGHT.longPressMs);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g: any = gesture.current;
    const box = containerRef.current!.getBoundingClientRect(); const p = localPt(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    if (e.pointerType === 'mouse' && e.buttons === 0) { scheduleHover(e); return; }
    if (g.mode === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y); if (!dist || !g.pinchDist) return;
      const s = clamp(g.pinchScale * dist / g.pinchDist, fitS.current, fitS.current * 14);
      const [rx, ry] = rotPt(g.pinchImg.x, g.pinchImg.y, tf.current.rot);
      tf.current = clampTf({ ...tf.current, s, x: (a.x + b.x) / 2 - rx * s, y: (a.y + b.y) / 2 - ry * s }, box.width, box.height);
      apply(); setScaleUiThrottled(s); return;
    }
    if (!g.startTf) return;
    const dx = e.clientX - g.lastX, dy = e.clientY - g.lastY;
    const total = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
    if (g.mode === 'explore') { const h = hitTest(e.clientX, e.clientY); if (h) setTouch(h); return; }
    if (total > HIGHLIGHT.tapMoveThresholdPx) {
      if (g.mode !== 'pan') { g.mode = 'pan'; if (g.timer) clearTimeout(g.timer); }
      if (g.mode === 'pan') {
        tf.current = clampTf({ ...tf.current, x: tf.current.x + dx, y: tf.current.y + dy }, box.width, box.height);
        apply(); g.lastX = e.clientX; g.lastY = e.clientY;
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const g: any = gesture.current;
    pointers.current.delete(e.pointerId);
    if (g.timer) { clearTimeout(g.timer); g.timer = null; }
    if (g.mode === 'pinch') { if (pointers.current.size === 0) { g.mode = 'idle'; window.dispatchEvent(new Event('plotsell-interact')); } return; }
    if (g.mode === 'explore') { g.mode = 'idle'; return; } // keep last highlighted; require a further tap to open
    if (g.mode === 'pan') { g.mode = 'idle'; setScaleUiThrottled(tf.current.s, true); saveTf(); window.dispatchEvent(new Event('plotsell-interact')); return; }
    // Tap / click (minimal movement): first tap selects (zoom + info panel);
    // tapping the already-selected plot again opens its photos page.
    const hit = hitTest(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') {
      if (hit) { if (hit === selectedId && hit.startsWith('plot-')) onPlotOpenPhotos?.(hit); else selectPlot(hit); }
      else { setHovered(null); setTouch(null); if (selectedId) selectPlot(null); }
    } else {
      if (!hit) { setTouch(null); }
      else if (hit === selectedId && hit.startsWith('plot-')) onPlotOpenPhotos?.(hit); // second tap -> photos
      else selectPlot(hit); // first tap -> zoom + panel
    }
    g.mode = 'idle'; setScaleUiThrottled(tf.current.s, true);
    window.dispatchEvent(new Event('plotsell-interact'));
  };

  const onWheel = (e: React.WheelEvent) => {
    const box = containerRef.current!.getBoundingClientRect();
    const lx = e.clientX - box.left, ly = e.clientY - box.top;
    const img = toImage(lx, ly);
    const t = tf.current;
    const s = clamp(t.s * Math.exp(-e.deltaY * 0.0015), fitS.current, fitS.current * 14);
    const [rx, ry] = rotPt(img.x, img.y, t.rot);
    tf.current = clampTf({ ...t, s, x: lx - rx * s, y: ly - ry * s }, box.width, box.height); apply(); setScaleUiThrottled(tf.current.s); saveTf(); window.dispatchEvent(new Event('plotsell-interact'));
  };

  const resetView = () => {
    const box = containerRef.current!.getBoundingClientRect();
    const portrait = box.height > box.width;
    const rot = portrait && Math.max(box.width / H, box.height / W) < Math.max(box.width / W, box.height / H) * 0.9 ? 90 : tf.current.rot === 90 && !portrait ? 0 : tf.current.rot;
    animateTo(fitTransform(box.width, box.height, rot), 420);
  };

  const dim = activeId ? HIGHLIGHT.dimBrightness : filterIds ? HIGHLIGHT.filterDimBrightness : 1;
  const glowIds = new Map<string, number>();
  for (const r of recommendedIds) glowIds.set(r.id, r.tier);
  if (filterIds) for (const id of filterIds) if (!glowIds.has(id)) glowIds.set(id, 3);
  const counter = 1 / (scaleUi || 0.1);
  const zoomRatio = scaleUi / (fitS.current || 0.1);
  const heroSrcset = (MANIFEST.hero.srcset as any[]).map(s => `${s.url} ${s.width}w`).join(', ');

  const cutoutImg = (p: (typeof PLOTS)[number], extraStyle?: React.CSSProperties, key?: string) => (
    <img key={key} src={p.enhancedAsset} alt="" draggable={false}
      style={{ position: 'absolute', left: p.crop.left, top: p.crop.top, width: p.crop.width, height: p.crop.height, ...extraStyle }} />
  );

  return (
    <div ref={containerRef} data-testid="masterplan-stage" className="absolute inset-0 overflow-hidden bg-ivory-2 touch-none select-none"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHovered(null); }}
      onWheel={onWheel} onDoubleClick={(e) => { const hit = hitTest(e.clientX, e.clientY); if (hit?.startsWith('plot-')) { onPlotOpenPhotos?.(hit); return; } onWheel({ clientX: e.clientX, clientY: e.clientY, deltaY: -420 } as any); }}
      onKeyDown={(e) => { if (e.key === 'Escape') { selectPlot(null); setTouch(null); setHovered(null); useStore.getState().setSheet(null); } }}
      tabIndex={0} aria-label="Interactive masterplan. Use the plot list for keyboard selection.">
      {/* one shared transformed stage: every layer lives in image coordinates */}
      <div ref={stageRef} className="absolute left-0 top-0 origin-top-left will-change-transform" style={{ width: W, height: H }}>
        <div className="absolute inset-0" style={{ filter: `brightness(${dim})`, transition: `filter ${HIGHLIGHT.dimTransitionMs}ms ease` }}>
          <img src={MANIFEST.hero.srcset[MANIFEST.hero.srcset.length - 1].url} srcSet={heroSrcset} sizes="(max-width:768px) 1200px, 2208px"
            alt="Masterplan of the plotted development" className="h-full w-full" fetchPriority="high" loading="eager" decoding="async" draggable={false}
            style={MANIFEST.hero.placeholder ? { backgroundImage: `url(${MANIFEST.hero.placeholder})`, backgroundSize: 'cover' } : undefined} />
        </div>
        {/* Only three plot types: Recommended (glow layers below), Available (normal), Booked (grey + red stripes).
            Layers sit over the original cutouts; plot PNG pixels are never recoloured. */}
        <div className="pointer-events-none absolute inset-0" style={{ opacity: recOnly ? 0.35 : activeId ? 0.6 : 1, transition: 'opacity 300ms ease' }}>
          {PLOTS.map(p => {
            if (p.id === activeId || p.status !== 'reserved') return null;
            // Booked: fully greyscale plot + thin red diagonal stripes masked to the exact plot shape.
            return (
              <span key={p.id}>
                {cutoutImg(p, { filter: 'grayscale(1) brightness(.8) contrast(1.02)', opacity: 0.95 }, p.id + '-grey')}
                <span aria-hidden style={{
                  position: 'absolute', left: p.crop.left, top: p.crop.top, width: p.crop.width, height: p.crop.height,
                  background: 'repeating-linear-gradient(45deg, rgba(205,28,28,.88) 0 3.5px, rgba(205,28,28,0) 3.5px 10px)',
                  WebkitMaskImage: `url(${p.enhancedAsset})`, maskImage: `url(${p.enhancedAsset})`,
                  WebkitMaskSize: `${p.crop.width}px ${p.crop.height}px`, maskSize: `${p.crop.width}px ${p.crop.height}px`,
                  WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                }} />
              </span>
            );
          })}
        </div>
        {/* Recommended base layer: the plot PNG itself brightened/saturated at all times,
            so it never looks like a dark booked plot at the bottom of the pulse. */}
        <div className="pointer-events-none absolute inset-0" style={{ opacity: activeId ? 0.5 : 1, transition: 'opacity 300ms ease' }}>
          {PLOTS.map(p => {
            if (!p.recommended || p.status === 'sold' || p.id === activeId) return null;
            return cutoutImg(p, { filter: 'brightness(1.28) saturate(1.42) contrast(1.04)', opacity: 1 }, p.id + '-recbase');
          })}
        </div>
        <div className="pointer-events-none absolute inset-0" style={{ opacity: !showRecommended ? 0 : activeId ? 0.4 : 1, transition: 'opacity 300ms ease' }}>
          {PLOTS.map(p => {
            if (!p.recommended || p.status === 'sold' || p.id === activeId) return null;
            const strong = recOnly;
            return cutoutImg(p, {
              filter: strong
                ? 'drop-shadow(0 0 26px rgba(255,118,0,.98)) drop-shadow(0 0 7px rgba(255,140,0,.98)) brightness(1.42) saturate(2.4) sepia(.62) hue-rotate(-38deg)'
                : 'drop-shadow(0 0 16px rgba(255,118,0,.95)) brightness(1.32) saturate(2.2) sepia(.58) hue-rotate(-38deg)',
              opacity: 1, animation: 'rec-pulse 1.3s ease-in-out infinite',
            }, p.id + '-rec');
          })}
        </div>
        {/* Persistent "Commercial Use" labels on commercial amenity areas (visible without clicking) */}
        {AMENITIES.filter(a => a.use === 'Commercial' && a.centroid).map(a => (
          <div key={a.id} className="pointer-events-none absolute z-[6]" style={{ left: a.centroid!.x, top: a.centroid!.y, transform: `translate(-50%,-50%) rotate(${-tf.current.rot}deg) scale(${clamp(counter, 0.35, 2.6)})` }}>
            <span className="whitespace-nowrap rounded border border-[#FF7600] bg-ivory/90 px-2 py-1 text-[15px] font-semibold tracking-wide text-[#B35A00]">Commercial Use</span>
          </div>
        ))}
        {/* finder/filter emphasis (soft feather glow, skips plots already in the yellow layer) */}
        <div className="pointer-events-none absolute inset-0" style={{ opacity: activeId ? 0.5 : 1, transition: 'opacity 300ms ease' }}>
          {[...glowIds.entries()].map(([id, tier]) => {
            const pp = PLOT_BY_ID.get(Number(id.replace('plot-', ''))); if (pp?.recommended) return null;
            const p = PLOT_BY_ID.get(Number(id.replace('plot-', ''))); if (!p || id === activeId) return null;
            const o = tier === 1 ? 0.95 : tier === 2 ? 0.7 : 0.45;
            return cutoutImg(p, { filter: `drop-shadow(0 0 ${tier === 1 ? 22 : 12}px rgba(216,178,110,.8)) brightness(1.14)`, opacity: o, ['--glow-o' as any]: o, animation: 'glow-breathe 3.5s ease-in-out infinite' }, id);
          })}
        </div>
        {/* previous cutout crossfade-out */}
        {prevId && prevId !== activeId && (() => { const p = PLOT_BY_ID.get(Number(prevId.replace('plot-', ''))); return p ? cutoutImg(p, { animation: 'plot-out 240ms ease forwards', filter: 'drop-shadow(0 0 10px rgba(242,199,120,.45)) brightness(1.07)' }, 'prev') : null; })()}
        {/* active enhanced cutout at full brightness (never dimmed) */}
        {activePlot && cutoutImg(activePlot, { animation: 'plot-in 220ms ease', filter: 'drop-shadow(0 0 10px rgba(242,199,120,.40))', zIndex: 5 }, 'active')}
        {activeAmenity?.cutout && activeAmenity.crop && (
          <img src={activeAmenity.cutout} alt="" draggable={false} style={{ position: 'absolute', left: activeAmenity.crop.left, top: activeAmenity.crop.top, width: activeAmenity.crop.width, height: activeAmenity.crop.height, animation: 'plot-in 220ms ease', filter: 'brightness(1.06) saturate(1.05) drop-shadow(0 0 12px rgba(242,199,120,.45))', zIndex: 5 }} />
        )}
        {/* zoom labels */}
        {zoomRatio > 3.2 && PLOTS.map(p => (
          <div key={p.id} className="pointer-events-none absolute chip-num" style={{ left: p.centroid.x, top: p.centroid.y, transform: `translate(-50%,-50%) rotate(${-tf.current.rot}deg) scale(${Math.min(counter, 2.2)})`, fontSize: 15, fontWeight: 600, color: '#1F1E1B', textShadow: '0 1px 6px rgba(247,244,238,.9)' }}>{p.plotNumber}</div>
        ))}
        {activeAmenity && activeAmenity.centroid && (
          <div className="pointer-events-none absolute z-10" style={{ left: activeAmenity.centroid.x, top: activeAmenity.centroid.y, transform: `translate(-50%,-160%) rotate(${-tf.current.rot}deg) scale(${clamp(counter, 0.4, 3)})`, transformOrigin: 'bottom center' }}>
            <div className="whitespace-nowrap rounded border border-hairline bg-ivory px-3 py-2 text-center shadow-sm">
              <div className="font-display text-[20px] leading-none">{activeAmenity.name}</div>
              <div className="mt-1 text-[12px] tracking-wide text-muted">{formatAreaDual(activeAmenity.areaSqFt)}{activeAmenity.use ? ` · ${activeAmenity.use} use` : ''}</div>
            </div>
          </div>
        )}
        {/* active plot chip */}
        {activePlot && (
          <div className="pointer-events-none absolute z-10" style={{ left: activePlot.centroid.x, top: activePlot.centroid.y, transform: `translate(-50%,-160%) rotate(${-tf.current.rot}deg) scale(${clamp(counter, 0.4, 3)})`, transformOrigin: 'bottom center' }}>
            <div className="whitespace-nowrap rounded border border-hairline bg-ivory px-3 py-2 text-center shadow-sm">
              <div className="font-display text-[22px] leading-none chip-num">Plot {activePlot.plotNumber}</div>
              <div className="mt-1 text-[12px] tracking-wide text-muted">{formatAreaDual(activePlot.areaSqFt)} · {STATUS_LABEL_FALLBACK(activePlot)}</div>
            </div>
          </div>
        )}
      </div>

      {/* keyboard-accessible plot controls (visible on focus) */}
      <div className="sr-focusable" aria-label="Plot list">
        {PLOTS.map(p => (
          <button key={p.id} className="block bg-ivory px-3 py-2 text-left text-sm ring-2 ring-champagne"
            aria-label={`Plot ${p.plotNumber}, ${p.areaSqFt ? p.areaSqFt.toLocaleString('en-IN') + ' square feet' : 'area to be confirmed'}, ${STATUS_LABEL_FALLBACK(p)}. Press Enter to select.`}
            onFocus={() => setFocused(p.id)} onBlur={() => setFocused(null)}
            onClick={() => selectPlot(p.id)}>Plot {p.plotNumber}</button>
        ))}
      </div>
      <button type="button" onClick={resetView} className="absolute bottom-[calc(env(safe-area-inset-bottom)+88px)] right-4 z-20 flex h-11 items-center gap-1.5 rounded border border-hairline bg-ivory/95 px-3 text-[13px] font-medium [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[calc(env(safe-area-inset-bottom)+64px)] landscape:bottom-[calc(env(safe-area-inset-bottom)+12px)]" aria-label="Reset view">
        Reset view
      </button>
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-muted"><span className="flex items-center gap-2"><Spinner /> Loading masterplan…</span></div>}
    </div>
  );
}
const STATUS_LABEL_FALLBACK = (p: any) => p.status === 'available' ? 'Available' : p.status === 'reserved' ? 'Reserved' : p.status === 'sold' ? 'Sold' : p.status === 'not_released' ? 'Not released' : 'Availability to be confirmed';
