'use client';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Menu, Search, Heart, Share2, Images, X, Phone } from 'lucide-react';
import { BUILDER, IS_DEMO_DATA, PLOTS, PLOT_BY_STR_ID, PROJECT, STATUS_LABEL, areaLabel } from '@/config/project';
import { useStore, hydrateLists } from '@/store/experience';
import { whatsappLink, imagesForPlot } from '@/lib/share';
import { sharePlot, pickPlot } from '@/components/plots/Sheets';
import { IconButton, labelCls, WhatsAppBadge, WhatsAppLink } from '@/components/ui/ui';
import FullscreenButton from '@/components/ui/FullscreenButton';
import { sampleAmenitiesForPlot } from '@/lib/sampleAmenities';
import { drawingDimensionsForPlot } from '@/lib/dimensions';
import { neighboursOf } from '@/lib/neighbours';
import { loadOverridesFromServer } from '@/lib/applyOverrides';

const Masterplan3D = dynamic(() => import('@/components/masterplan3d/Masterplan3D'), { ssr: false, loading: () => <div className="absolute inset-0 grid place-items-center text-sm text-muted">Loading 3D layout…</div> });
const PlotGallery = dynamic(() => import('@/components/gallery/PlotGallery'), { ssr: false });
const MenuSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.MenuSheet), { ssr: false });
const FiltersSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.FiltersSheet), { ssr: false });
const FinderSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.FinderSheet), { ssr: false });
const ShortlistSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.ShortlistSheet), { ssr: false });
const CompareSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.CompareSheet), { ssr: false });
const PlotListSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.PlotListSheet), { ssr: false });
const EnquirySheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.EnquirySheet), { ssr: false });
const InfoSheet = dynamic(() => import('@/components/plots/Sheets').then(m => m.InfoSheet), { ssr: false });

type Peek = 'peek' | 'half' | 'full';

export default function Home() {
  const selectedId = useStore(s => s.selectedId);
  const sheet = useStore(s => s.sheet);
  const setSheet = useStore(s => s.setSheet);
  const shortlist = useStore(s => s.shortlist), toggleShortlist = useStore(s => s.toggleShortlist);
  const compare = useStore(s => s.compare), toggleCompare = useStore(s => s.toggleCompare);
  const recommendedIds = useStore(s => s.recommendedIds);
  const filterIds = useStore(s => s.filterIds);
  const [peek, setPeek] = useState<Peek>('peek');
  // Header minimizes ONLY in short landscape (mobile/tablet landscape) after the map is touched.
  const [chromeMin, setChromeMin] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
    const onChange = () => { if (!mq.matches) setChromeMin(false); };
    const onInteract = () => { if (mq.matches) setChromeMin(true); };
    mq.addEventListener('change', onChange);
    window.addEventListener('plotsell-interact', onInteract);
    return () => { mq.removeEventListener('change', onChange); window.removeEventListener('plotsell-interact', onInteract); };
  }, []);

  const plot = selectedId ? PLOT_BY_STR_ID.get(selectedId) : null;
  const rec = useMemo(() => plot ? recommendedIds.find(r => r.id === plot.id) : null, [plot, recommendedIds]);

  const router = useRouter();
  const recOnly = useStore(s => s.recOnly);
  const [, setPlotVersion] = useState(0);
  useEffect(() => {
    hydrateLists();
    loadOverridesFromServer();
    const onUpd = () => setPlotVersion(v => v + 1);
    window.addEventListener('plots-updated', onUpd);
    const st = useStore.getState();
    if (!st.recommendedIds.length) st.setRecommended(PLOTS.filter(p => p.recommended && p.status !== 'sold').map(p => ({ id: p.id, tier: 1, reasons: ['Developer’s priority corner plot'] })));
    return () => window.removeEventListener('plots-updated', onUpd);
  }, []);
  useEffect(() => { if (plot) setPeek('half'); }, [selectedId]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(null); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [setSheet]);

  const closePlot = () => { (window as any).__plotsell3d?.selectPlot(null); useStore.getState().select(null); };
  const wa = plot ? whatsappLink(plot) : null;
  const cyclePeek = () => setPeek(p => p === 'peek' ? 'half' : p === 'half' ? 'full' : 'peek');
  const peekH = peek === 'peek' ? '210px' : peek === 'half' ? '52dvh' : '88dvh';

  const detailBody = plot && <>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className={labelCls}>PLOT</p>
        <h2 className="font-display text-[34px] font-light leading-none chip-num">{plot.plotNumber}</h2>
        <p className="mt-1.5 text-[20px] font-medium chip-num">{areaLabel(plot)}</p>
        <p className={`mt-1 text-[20px] font-semibold leading-tight ${plot.status === 'available' ? 'text-avail' : plot.status === 'reserved' ? 'text-[#8A5A5A]' : 'text-muted'}`}>
          {plot.status === 'available' ? '✅ Available' : plot.status === 'reserved' ? '❌ Booked' : STATUS_LABEL[plot.status]}
          {plot.primaryFacing ? <span className="text-[15px] font-normal text-muted"> · {plot.primaryFacing} facing</span> : null}
        </p>
        {plot.status === 'reserved' && <p className="mt-0.5 text-[14px] text-muted">Oops, already booked 😓</p>}
      </div>
      <IconButton label="Close plot details" onClick={closePlot}><X size={18} strokeWidth={1.5} /></IconButton>
    </div>
    {plot.featured && <p className="mt-2 text-[13px] font-medium text-champagne">Developer’s pick{plot.featuredReason ? ` — ${plot.featuredReason}` : ''}</p>}
    {rec && rec.reasons.length > 0 && <p className="mt-2 text-[13px] text-muted">Recommended: {rec.reasons.join(' · ')}</p>}
    <div className="mt-3">
      <WhatsAppLink href={wa ?? BUILDER.phoneHref}>Enquire on WhatsApp</WhatsAppLink>
    </div>
    <div className="mt-3" aria-label="Nearby highlights (sample)">
      <p className={labelCls}>NEARBY HIGHLIGHTS (SAMPLE)</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {sampleAmenitiesForPlot(plot.plotNumber).map((a, i) => (
          <li key={a.label} style={{ animation: `fade-slide .45s ease ${i * 90}ms both` }}
            className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-[13px] ${a.important ? 'border-champagne bg-champagne/10 font-medium' : 'border-hairline'}`}>
            <span aria-hidden>{a.emoji}</span>{a.label}{a.important && <span className="text-[11px] text-champagne">★</span>}
          </li>
        ))}
      </ul>
    </div>
    <dl className="mt-4 border-t border-hairline text-[15px]">
      {([
        ['DIMENSIONS', plot.dimensions ?? drawingDimensionsForPlot(plot.plotNumber) ?? 'To be confirmed'],
        ['FACING', plot.primaryFacing ?? 'To be confirmed'],
        ['ROAD WIDTH', plot.roadWidthFt ? `${plot.roadWidthFt} ft` : 'To be confirmed'],
        ['CORNER PLOT', plot.cornerPlot ? 'Yes' : 'No'],
        ...(plot.priceInr ? [['PRICE', `₹${plot.priceInr.toLocaleString('en-IN')}`] as const] : []),
      ] as const).map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 border-b border-hairline/60 py-2.5">
          <dt className={labelCls}>{k}</dt>
          <dd className="text-right text-[17px] font-medium chip-num">{v}</dd>
        </div>
      ))}
    </dl>
    <div className="mt-4">
      <p className={labelCls}>NEIGHBOURS</p>
      <div className="mt-1.5 grid gap-1.5">
        {neighboursOf(plot.plotNumber).map(({ plot: np, ownerSurname }) => (
          <button key={np.id} onClick={() => pickPlot(np.id)} style={{ animation: `fade-slide .4s ease ${np.plotNumber % 4 * 70}ms both` }}
            className="flex min-h-11 items-center justify-between rounded border border-hairline px-3 text-left text-[14px]">
            <span>Plot {np.plotNumber}{np.recommended ? ' · Recommended' : ''}</span>
            <span className="text-[13px] text-muted">{STATUS_LABEL[np.status]}{ownerSurname ? ` · ${ownerSurname}` : ''}</span>
          </button>
        ))}
      </div>
    </div>
    <div className="mt-3 flex items-center gap-2">
      <button onClick={() => router.push(`/plot/${plot.plotNumber}`)} aria-label={`View photos of Plot ${plot.plotNumber}`} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded border border-hairline text-[14px] font-medium"><Images size={17} strokeWidth={1.5} /> Photos</button>
      <button onClick={() => toggleShortlist(plot.id)} aria-pressed={shortlist.includes(plot.id)} aria-label="Shortlist plot" className="flex h-12 w-12 items-center justify-center rounded border border-hairline"><Heart size={18} strokeWidth={1.5} fill={shortlist.includes(plot.id) ? '#A9853F' : 'none'} /></button>
      <button onClick={() => sharePlot(plot)} aria-label="Share plot" className="flex h-12 w-12 items-center justify-center rounded border border-hairline"><Share2 size={18} strokeWidth={1.5} /></button>
    </div>
    <div className="mt-2 grid grid-cols-3 gap-2">
      <button onClick={() => setSheet('enquiry')} className="flex min-h-12 items-center justify-center rounded border border-charcoal px-1 text-[13px] font-medium">Schedule Site Visit</button>
      <button onClick={() => setSheet('enquiry')} className="flex min-h-12 items-center justify-center rounded border border-hairline px-1 text-[13px] font-medium">Request Callback</button>
      <button onClick={() => { toggleCompare(plot.id); }} aria-pressed={compare.includes(plot.id)} className={`flex min-h-12 items-center justify-center rounded border px-1 text-[13px] font-medium ${compare.includes(plot.id) ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline'}`}>Compare{compare.includes(plot.id) ? ' ✓' : ''}</button>
    </div>
    {compare.length > 1 && <button onClick={() => setSheet('compare')} className="mt-2 flex min-h-11 w-full items-center justify-center text-[13px] font-medium underline underline-offset-4">View comparison ({compare.length})</button>}
  </>;

  return (
    <main className="relative h-[100dvh] overflow-hidden bg-ivory">
      <Masterplan3D
        onSelectPlot={(id) => { const p = PLOT_BY_STR_ID.get(id); if (p) router.prefetch(`/plot/${p.plotNumber}`); /* first tap/click: zoom + info panel + PiP */ }}
        onPlotOpenPhotos={(id) => { const p = PLOT_BY_STR_ID.get(id); if (p) router.push(`/plot/${p.plotNumber}`); }}
        onSelectAmenity={(id) => { setTimeout(() => router.push(`/amenity/${id}`), 480); }} />
      {/* Minimized widget (short landscape + map touched): only WhatsApp + Google Maps, top-left. Tap widget to restore header. */}
      {chromeMin && (
        <div role="button" tabIndex={0} aria-label="Show header" onClick={() => setChromeMin(false)} onKeyDown={(e) => { if (e.key === 'Enter') setChromeMin(false); }}
          className="absolute left-3 top-[calc(env(safe-area-inset-top)+10px)] z-30 flex items-center gap-1 rounded-full border border-hairline bg-ivory/95 p-1 shadow-sm" style={{ animation: 'fade-in 200ms ease' }}>
          <a href={`https://wa.me/${BUILDER.whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${BUILDER.project.nameShort}. Please share details.`)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp enquiry" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1FA855]"><WhatsAppBadge className="h-6 w-6" /></a>
          <a href={BUILDER.mapsQuery} target="_blank" rel="noreferrer" aria-label="Project location on Google Maps" className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-ivory"><img src="/google-maps-pin.png" alt="" className="h-6 w-6 object-contain" /></a>
        </div>
      )}
      {/* Header: static everywhere; slides away only when minimized in short landscape after map touch */}
      <header className="absolute inset-x-0 top-0 z-30 border-b border-hairline bg-ivory transition-transform duration-300" style={{ paddingTop: 'env(safe-area-inset-top)', transform: chromeMin ? 'translateY(-105%)' : 'translateY(0)', pointerEvents: chromeMin ? 'none' : 'auto' }}>
        <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BUILDER.logo} alt="Sanmitra Developers" className="h-12 w-auto max-w-[150px] shrink-0 object-contain sm:h-16 sm:max-w-[210px]" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate font-display text-[24px] leading-tight">Sanmitra Developers</p>
              <p className="truncate text-[12px] tracking-wide text-muted">{BUILDER.tagline}</p>
            </div>
          </div>
          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="Contact">
            <a href={BUILDER.phoneHref} aria-label={`Call Sanmitra Developers ${BUILDER.phoneDisplay}`} className="flex h-11 items-center gap-1.5 rounded border border-hairline px-2.5 text-[13px] font-medium sm:px-3.5 sm:text-[14px]"><Phone size={16} strokeWidth={1.5} /> <span className="hidden min-[400px]:inline">Call</span></a>
            <a href={`https://wa.me/${BUILDER.whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${BUILDER.project.nameShort}. Please share details.`)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp enquiry" className="flex h-11 items-center gap-1.5 rounded bg-[#1FA855] px-2.5 text-[13px] font-semibold text-white sm:px-3.5 sm:text-[14px]"><WhatsAppBadge className="h-6 w-6" /> <span className="hidden min-[400px]:inline">WhatsApp</span></a>
            <a href={BUILDER.mapsQuery} target="_blank" rel="noreferrer" aria-label="Project location on Google Maps" className="flex h-11 items-center gap-1.5 rounded border border-hairline px-2.5 text-[13px] font-medium sm:px-3.5 sm:text-[14px]"><img src="/google-maps-pin.png" alt="" className="h-5 w-5 shrink-0 object-contain" /> <span className="hidden min-[400px]:inline">Location</span></a>
            <IconButton label="Menu" onClick={() => setSheet('menu')}><Menu size={19} strokeWidth={1.5} /></IconButton>
          </nav>
        </div>
      </header>
      {/* filter chips + legend */}
      <div className={`absolute left-4 top-[calc(env(safe-area-inset-top)+86px)] z-20 flex flex-col items-start gap-1.5 sm:top-[calc(env(safe-area-inset-top)+104px)] [@media(orientation:landscape)_and_(max-height:520px)]:top-auto [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[calc(env(safe-area-inset-bottom)+12px)] ${chromeMin ? 'hidden' : ''} ${plot ? 'max-sm:portrait:hidden' : ''}`} role="group" aria-label="Plot filters">
        <div className="flex gap-1.5">
          <button onClick={() => { useStore.getState().setFilterIds(null); useStore.getState().setRecOnly(false); }} aria-pressed={!filterIds && !recOnly} className={`min-h-11 rounded border px-3 text-[13px] font-medium ${!filterIds && !recOnly ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline bg-ivory/95'}`}>All</button>
          <button onClick={() => { useStore.getState().setFilterIds(PLOTS.filter(p => p.status === 'available').map(p => p.id)); useStore.getState().setRecOnly(false); }} aria-pressed={!!filterIds && !recOnly} className={`min-h-11 rounded border px-3 text-[13px] font-medium ${filterIds && !recOnly ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline bg-ivory/95'}`}>Available</button>
          <button onClick={() => { const next = !recOnly; useStore.getState().setRecOnly(next); useStore.getState().setShowRecommended(true); useStore.getState().setFilterIds(next ? PLOTS.filter(p => p.recommended && p.status === 'available').map(p => p.id) : PLOTS.filter(p => p.recommended).map(p => p.id)); }} aria-pressed={recOnly} className={`min-h-11 rounded border px-3 text-[13px] font-medium ${recOnly ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline bg-ivory/95'}`}>Recommended</button>
          <button onClick={() => setSheet('filters')} aria-label="Search and filter plots" className="hidden min-h-11 items-center gap-1.5 rounded border border-hairline bg-ivory/95 px-3 text-[13px] font-medium [@media(orientation:landscape)_and_(max-height:520px)]:flex"><Search size={16} strokeWidth={1.5} /> Search{filterIds ? ` · ${filterIds.length}` : ''}</button>
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded bg-ivory/85 px-2 py-1 text-[11px] text-charcoal [@media(orientation:landscape)_and_(max-height:520px)]:hidden">
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-[2px] border-2 border-[#FF7600]" /> Recommended</span>
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#7DB35A]" /> Available</span>
          <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: 'repeating-linear-gradient(45deg,#CD1C1C 0 1.5px,#9A958C 1.5px 4px)' }} /> Booked</span>
        </p>
        {IS_DEMO_DATA && <p className="rounded bg-ivory/85 px-2 py-1 text-[11px] text-muted [@media(orientation:landscape)_and_(max-height:520px)]:hidden">Sample availability</p>}
      </div>
      <button onClick={() => setSheet('filters')} className={`absolute bottom-[calc(env(safe-area-inset-bottom)+20px)] left-4 z-20 flex h-12 items-center gap-2 rounded border border-hairline bg-ivory/95 px-4 text-[14px] font-medium shadow-sm [@media(orientation:landscape)_and_(max-height:520px)]:hidden ${chromeMin ? 'hidden' : ''}`} aria-label="Search and filter plots">
        <Search size={18} strokeWidth={1.5} /> Search / Filter{filterIds ? ` · ${filterIds.length}` : ''}
      </button>
      {shortlist.length > 0 && <button onClick={() => setSheet('shortlist')} className="absolute bottom-[calc(env(safe-area-inset-bottom)+20px)] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded border border-hairline bg-ivory/95 px-3 py-2 text-[13px] font-medium sm:flex"><Heart size={16} strokeWidth={1.5} /> Shortlist ({shortlist.length})</button>}

      {/* selected plot: zoom stays on masterplan; PiP preview bottom-left opens the full plot page on tap */}
      {plot && sheet == null && (() => {
        const pipImg = imagesForPlot(plot).all[0];
        return (
          <div className="absolute bottom-[calc(52dvh+24px)] left-4 z-30 w-[164px] max-sm:portrait:w-[116px] landscape:bottom-[calc(env(safe-area-inset-bottom)+84px)] sm:w-[200px] [@media(orientation:landscape)_and_(max-height:520px)]:w-[148px] [@media(orientation:landscape)_and_(max-height:520px)]:bottom-[calc(env(safe-area-inset-bottom)+64px)]" style={{ animation: 'fade-in 220ms ease' }}>
            <button onClick={() => router.push(`/plot/${plot.plotNumber}`)} onPointerEnter={() => router.prefetch(`/plot/${plot.plotNumber}`)} onFocus={() => router.prefetch(`/plot/${plot.plotNumber}`)} aria-label={`View Plot ${plot.plotNumber} details`} className="block w-full overflow-hidden rounded border border-hairline bg-ivory text-left shadow-sheet">
              {pipImg && <img src={pipImg.variants['828']} alt="" className="aspect-[4/3] w-full object-cover [@media(orientation:landscape)_and_(max-height:520px)]:aspect-[16/9]" />}
              <span className="block px-3 py-2">
                <span className="font-display text-[20px] leading-none">Plot {plot.plotNumber}</span>
                <span className="mt-0.5 block text-[12px] text-muted chip-num max-sm:portrait:hidden">{areaLabel(plot)} · {STATUS_LABEL[plot.status]}</span>
                <span className="mt-0.5 block text-[12px] font-medium text-champagne">{plot.status !== 'available' ? 'See similar available plots' : 'Tap picture to view →'}</span>
              </span>
            </button>
            <button onClick={closePlot} aria-label="Close plot preview" className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-ivory shadow-sm"><X size={15} strokeWidth={1.5} /></button>
          </div>
        );
      })()}

      {/* info panel opens immediately on selection (zoom + panel); images stay only in the PiP */}
      {plot && sheet == null && <>
        <section aria-label={`Plot ${plot.plotNumber} details`} className="absolute inset-x-0 bottom-0 z-20 rounded-t-lg bg-ivory shadow-sheet transition-[height] duration-300 landscape:hidden" style={{ height: peekH }}>
          <button onClick={cyclePeek} aria-label="Expand plot details" className="flex w-full justify-center pb-1 pt-2"><span className="h-1 w-10 rounded bg-hairline" /></button>
          <div className={`h-[calc(100%-20px)] overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] ${plot.status === 'reserved' ? 'saturate-[.55]' : ''}`}>{detailBody}</div>
        </section>
        <aside aria-label={`Plot ${plot.plotNumber} details`} className={`absolute bottom-0 right-0 top-0 z-20 hidden w-[35%] max-w-[420px] overflow-y-auto border-l border-hairline bg-ivory px-6 pb-6 pt-[96px] landscape:block ${plot.status === 'reserved' ? 'saturate-[.55]' : ''}`}>
          {detailBody}
        </aside>
      </>}

      {sheet === 'gallery' && plot && <PlotGallery plot={plot} onBack={() => setSheet(null)} onEnquire={() => setSheet('enquiry')} />}
      {sheet === 'menu' && <MenuSheet openGallery={() => { if (plot) setSheet('gallery'); else setSheet('plots'); }} />}
      {sheet === 'filters' && <FiltersSheet />}
      {sheet === 'finder' && <FinderSheet />}
      {sheet === 'shortlist' && <ShortlistSheet />}
      {sheet === 'compare' && <CompareSheet />}
      {sheet === 'plots' && <PlotListSheet />}
      {sheet === 'enquiry' && <EnquirySheet plot={plot} />}
      {sheet === 'info' && <InfoSheet />}
      <style>{`@media (orientation: landscape) and (max-height: 600px) { .portrait-sheet { display: none !important; } }`}</style>
      <FullscreenButton />
    </main>
  );
}
