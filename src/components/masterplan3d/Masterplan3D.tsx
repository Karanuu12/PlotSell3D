'use client';
import { useEffect, useRef, useState } from 'react';
import { Compass, Home, Moon, Play, Square, Trees, MapPin } from 'lucide-react';
import { BUILDER, PLOTS, PLOT_BY_STR_ID } from '@/config/project';
import { useStore } from '@/store/experience';
import { Spinner } from '@/components/ui/ui';
import MasterplanViewer from '@/components/masterplan/MasterplanViewer';
import { createScene, type Scene3D, type View } from './scene';
import { SPOTS } from './scenery';

interface Props { onSelectPlot: (id: string) => void; onSelectAmenity?: (id: string) => void; onPlotOpenPhotos?: (id: string) => void }

const NEARBY = ['Swami Samarth Temple', 'Schools', 'Hospitals', 'Shopping', 'Banks', 'Bus stand', 'Railway station'];

export default function Masterplan3D(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLSpanElement>(null);
  const api = useRef<Scene3D | null>(null);
  const handlers = useRef(props);
  useEffect(() => { handlers.current = props; });

  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [homes, setHomes] = useState(false);
  const [evening, setEvening] = useState(false);
  const [touring, setTouring] = useState(false);
  const [caption, setCaption] = useState('');
  const [panel, setPanel] = useState<null | 'garden' | 'nearby'>(null);
  const [view, setView] = useState<View>('above');
  const [hint, setHint] = useState(true);
  const [version, setVersion] = useState(0);

  const selectedId = useStore(s => s.selectedId);
  const filterIds = useStore(s => s.filterIds);
  const recOnly = useStore(s => s.recOnly);
  const sheet = useStore(s => s.sheet);

  useEffect(() => {
    const canvas = canvasRef.current, labels = labelRef.current;
    if (!canvas || !labels) return;
    const select = (id: string | null) => {
      useStore.getState().select(id);
      if (!id) return;
      if (id.startsWith('plot-')) handlers.current.onSelectPlot(id);
      else handlers.current.onSelectAmenity?.(id);
    };
    let scene: Scene3D;
    try {
      scene = createScene(canvas, labels, () => needleRef.current, {
        onTap: id => {
          setPanel(null); setHint(false);
          const current = useStore.getState().selectedId;
          if (id && id === current && id.startsWith('plot-')) handlers.current.onPlotOpenPhotos?.(id);
          else select(id);
          window.dispatchEvent(new Event('plotsell-interact'));
        },
        onInteract: () => { setHint(false); setPanel(null); window.dispatchEvent(new Event('plotsell-interact')); },
        onCaption: setCaption,
        onTourEnd: () => setTouring(false),
      });
    } catch (e) {
      console.warn('3D unavailable, showing the flat masterplan.', e);
      setFailed(true);
      return;
    }
    api.current = scene;
    setReady(true);
    const onPlots = () => setVersion(v => v + 1);
    window.addEventListener('plots-updated', onPlots);
    // Deep link: /?plot=plot-024
    const q = new URLSearchParams(location.search).get('plot');
    if (q && PLOT_BY_STR_ID.has(q)) useStore.getState().select(q);
    // Same handle as the flat viewer: used by the search sheet and the end-to-end tests.
    (window as any).__plotsell3d = {
      selectPlot: select, showAll: () => scene.overview(true), hitAt: scene.hitAt, screenPointForPlot: scene.screenPointForPlot,
      screenPointForAmenity: scene.screenPointForAmenity, idMapReady: () => true,
    };
    const timer = window.setTimeout(() => setHint(false), 8000);
    return () => { window.clearTimeout(timer); window.removeEventListener('plots-updated', onPlots); scene.dispose(); api.current = null; };
  }, []);

  useEffect(() => {
    api.current?.update({
      plots: PLOTS.map(p => ({ status: p.status, recommended: p.recommended })),
      selectedId, filterIds, recOnly,
    });
    setView('above');
    if (selectedId) { setPanel(null); setHint(false); }
  }, [selectedId, filterIds, recOnly, version, ready]);

  if (failed) return <MasterplanViewer {...props} />;

  const toggleTour = () => {
    if (touring) { api.current?.stopTour(); return; }
    useStore.getState().select(null);
    setPanel(null); setHint(false); setTouring(true);
    const sizes = PLOTS.map(p => p.areaSqFt ?? 0).filter(Boolean);
    // Wait for the deselect to reach the scene before the tour takes over the camera.
    window.setTimeout(() => api.current?.startTour([
      `${PLOTS.length} plots, from ${Math.min(...sizes).toLocaleString('en-IN')} to ${Math.max(...sizes).toLocaleString('en-IN')} sq ft`,
      'Open space inside the layout', 'Proposed garden with temple, stage, play area and open gym',
      'Two amenity spaces marked for commercial use', 'Internal roads of 9 m and 12 m', 'Tap any plot to see its details',
    ]), 80);
  };

  const plotSelected = !!selectedId?.startsWith('plot-');
  const tools = [
    { label: 'North', on: false, run: () => api.current?.faceNorth(), icon: <span ref={needleRef} className="inline-flex"><Compass size={18} strokeWidth={1.5} /></span> },
    { label: 'Homes', on: homes, run: () => { api.current?.setHomes(!homes); setHomes(!homes); }, icon: <Home size={18} strokeWidth={1.5} /> },
    { label: 'Evening', on: evening, run: () => { api.current?.setEvening(!evening); setEvening(!evening); }, icon: <Moon size={18} strokeWidth={1.5} /> },
    { label: touring ? 'Stop' : 'Tour', on: touring, run: toggleTour, icon: touring ? <Square size={18} strokeWidth={1.5} /> : <Play size={18} strokeWidth={1.5} /> },
    { label: 'Garden', on: panel === 'garden', run: () => { useStore.getState().select(null); setPanel(panel === 'garden' ? null : 'garden'); window.setTimeout(() => api.current?.garden(''), 80); }, icon: <Trees size={18} strokeWidth={1.5} /> },
    { label: 'Nearby', on: panel === 'nearby', run: () => setPanel(panel === 'nearby' ? null : 'nearby'), icon: <MapPin size={18} strokeWidth={1.5} /> },
  ];
  const chip = 'min-h-11 shrink-0 rounded border border-hairline bg-ivory/95 px-3 text-[13px] font-medium';

  return (
    <div data-testid="masterplan-stage" className="absolute inset-0 overflow-hidden bg-ivory-2 select-none">
      <canvas ref={canvasRef} className="block h-full w-full touch-none" aria-label="3D view of the plot layout. Use the plot list for keyboard selection." />
      <div ref={labelRef} aria-hidden />

      {/* tool rail; hidden while a sheet is open or a landscape panel covers that side */}
      {sheet == null && !selectedId && (
        <div role="toolbar" aria-label="3D view tools" className={`absolute right-3 top-[calc(env(safe-area-inset-top)+140px)] z-10 flex flex-col gap-1.5 sm:top-[calc(env(safe-area-inset-top)+108px)] [@media(orientation:landscape)_and_(max-height:520px)]:top-[calc(env(safe-area-inset-top)+80px)] [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2`}>
          {tools.map(t => (
            <button key={t.label} type="button" onClick={t.run} aria-pressed={t.on} className={`flex h-12 w-14 flex-col items-center justify-center gap-0.5 rounded border text-[10px] font-medium shadow-sm ${t.on ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline bg-ivory/95'}`}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      )}

      {plotSelected && sheet == null && (
        <div role="group" aria-label="Camera view" className="absolute bottom-[calc(52dvh+24px)] right-3 z-10 flex flex-col gap-1.5 landscape:bottom-auto landscape:right-[calc(min(35%,420px)+12px)] landscape:top-[calc(env(safe-area-inset-top)+92px)]">
          {([['above', 'Above'], ['road', 'Road'], ['top', 'Top']] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={view === k} onClick={() => { setView(k); api.current?.setView(k); }} className={`${chip} ${view === k ? '!border-charcoal !bg-charcoal text-ivory' : ''}`}>{label}</button>
          ))}
        </div>
      )}

      {!selectedId && sheet == null && (
        <button type="button" onClick={() => { setPanel(null); api.current?.reset(); }} aria-label="Reset view" className={`${chip} absolute bottom-[calc(env(safe-area-inset-bottom)+72px)] right-4 z-10 [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[calc(env(safe-area-inset-bottom)+68px)]`}>Reset view</button>
      )}

      {panel && sheet == null && (
        <section aria-label={panel === 'garden' ? 'Garden' : 'Nearby places'} className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+128px)] z-20 mx-auto max-w-[440px] rounded-lg border border-hairline bg-ivory p-3 shadow-sheet">
          <p className="mb-2 text-[13px] font-semibold">{panel === 'garden' ? 'Proposed garden (artist’s impression)' : 'Nearby · opens Google Maps'}</p>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {panel === 'garden' ? <>
              {SPOTS.map(s => <button key={s.id} type="button" className={chip} onClick={() => api.current?.garden(s.id)}>{s.name}</button>)}
              <button type="button" className={`${chip} !border-charcoal`} onClick={() => props.onSelectAmenity?.('open-space')}>Photos →</button>
            </> : NEARBY.map(n => (
              <a key={n} className={`${chip} flex items-center`} target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/${encodeURIComponent(n)}/@${BUILDER.project.coordinates},14z`}>{n}</a>
            ))}
          </div>
        </section>
      )}

      {caption && <p aria-live="polite" className="pointer-events-none absolute inset-x-6 bottom-[calc(env(safe-area-inset-bottom)+136px)] z-10 mx-auto max-w-md rounded bg-charcoal/85 px-4 py-3 text-center font-display text-[20px] leading-snug text-ivory">{caption}</p>}
      {hint && ready && !caption && !panel && <p className="pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+136px)] left-1/2 z-10 w-max max-w-[92%] -translate-x-1/2 rounded-full bg-charcoal/85 px-3.5 py-2 text-center text-[12px] text-ivory [@media(orientation:landscape)_and_(max-height:520px)]:hidden">Swipe to turn · pinch to zoom · hold to orbit</p>}

      <div className="sr-focusable" aria-label="Plot list">
        {PLOTS.map(p => (
          <button key={p.id} className="block bg-ivory px-3 py-2 text-left text-sm ring-2 ring-champagne" onClick={() => { useStore.getState().select(p.id); props.onSelectPlot(p.id); }}>Plot {p.plotNumber}</button>
        ))}
      </div>
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-muted"><span className="flex items-center gap-2"><Spinner /> Loading 3D layout…</span></div>}
    </div>
  );
}
