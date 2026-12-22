'use client';
import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Share2, MessageCircle } from 'lucide-react';
import { imagesForPlot, whatsappLink } from '@/lib/share';
import { PROJECT, STATUS_LABEL, areaLabel, type Plot } from '@/config/project';
import { useStore } from '@/store/experience';
import { sharePlot } from '@/components/plots/Sheets';

export default function PlotGallery({ plot, onBack, onEnquire }: { plot: Plot; onBack: () => void; onEnquire: () => void }) {
  const { plotImages, general } = useMemo(() => imagesForPlot(plot), [plot]);
  const usingGeneral = plotImages.length === 0;
  const images = usingGeneral ? general : plotImages;
  const [idx, setIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shortlist = useStore(s => s.shortlist), toggleShortlist = useStore(s => s.toggleShortlist);
  const wa = whatsappLink(plot);
  const go = (i: number) => {
    const n = Math.max(0, Math.min(images.length - 1, i));
    setIdx(n);
    const el = scrollRef.current?.children[n] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  };
  const onScroll = () => {
    const el = scrollRef.current; if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== idx) setIdx(i);
  };
  const srcFor = (g: any, w: string) => g.variants[w] || g.variants['1400'] || g.variants['828'];
  const srcSet = (g: any) => Object.entries(g.variants).map(([w, u]) => `${u} ${w}w`).join(', ');

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-charcoal text-ivory lg:flex-row" role="dialog" aria-label={`Surroundings for Plot ${plot.plotNumber}`}>
      <button onClick={onBack} className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] z-20 flex h-11 w-11 items-center justify-center rounded border border-ivory/30 bg-charcoal/50" aria-label="Back to masterplan"><ArrowLeft size={19} strokeWidth={1.5} /></button>
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto" aria-label="Gallery images">
          {images.map((g, i) => (
            <figure key={g.imageId} className="relative h-full w-full shrink-0 snap-center">
              <img src={srcFor(g, '1400')} srcSet={srcSet(g)} sizes="100vw"
                alt={`${g.title} — ${g.type === 'photo' ? 'Site photograph' : 'Rendered visualisation'}${g.caption ? `. ${g.caption}` : ''}`}
                className="h-full w-full object-cover" loading={i <= 1 ? 'eager' : 'lazy'} draggable={false} />
              <figcaption className="absolute bottom-20 left-4 max-w-[80%] rounded bg-charcoal/55 px-2.5 py-1.5 text-[12px] leading-snug lg:bottom-4">
                {g.caption || g.title} · <span className="text-ivory/80">{g.type === 'photo' ? 'Site photograph' : 'Rendered visualisation'}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        {images.length > 1 && <>
          <button onClick={() => go(idx - 1)} disabled={idx === 0} className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal/50 disabled:opacity-30 md:flex" aria-label="Previous image"><ChevronLeft size={20} /></button>
          <button onClick={() => go(idx + 1)} disabled={idx === images.length - 1} className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal/50 disabled:opacity-30 md:flex" aria-label="Next image"><ChevronRight size={20} /></button>
          <div className="absolute bottom-[76px] right-4 rounded bg-charcoal/55 px-2 py-1 text-[12px] chip-num lg:bottom-4" aria-live="polite">{images.length ? `${idx + 1} / ${images.length}` : '0 / 0'}</div>
        </>}
      </div>
      <aside className="flex shrink-0 flex-col justify-between gap-2 border-t border-ivory/15 bg-charcoal px-5 py-3 pb-[calc(env(safe-area-inset-bottom)+12px)] lg:w-[340px] lg:border-l lg:border-t-0 lg:py-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-ivory/60">{usingGeneral ? 'GENERAL SITE GALLERY' : 'PLOT SURROUNDINGS'}</p>
          <h2 className="mt-1 font-display text-[30px] font-light leading-none">Plot {plot.plotNumber}</h2>
          <p className="mt-1.5 text-[14px] text-ivory/80 chip-num">{areaLabel(plot)} · {STATUS_LABEL[plot.status]}{plot.primaryFacing ? ` · ${plot.primaryFacing} facing` : ''}</p>
          {usingGeneral && <p className="mt-1 text-[12px] text-ivory/60">Verified plot-specific image locations are not yet available — showing general site images.</p>}
        </div>
        <div className="flex items-center gap-2">
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded bg-ivory text-[15px] font-medium text-charcoal"><MessageCircle size={18} strokeWidth={1.5} /> Enquire on WhatsApp</a>
            : <button disabled className="min-h-12 flex-1 rounded bg-ivory/30 text-[15px] font-medium" title="WhatsApp number to be configured">WhatsApp to be configured</button>}
          <button onClick={onEnquire} className="flex min-h-12 items-center rounded border border-ivory/40 px-3 text-[14px]">Site visit</button>
          <button onClick={() => toggleShortlist(plot.id)} aria-pressed={shortlist.includes(plot.id)} aria-label="Shortlist this plot" className="flex h-12 w-12 items-center justify-center rounded border border-ivory/40"><Heart size={18} strokeWidth={1.5} fill={shortlist.includes(plot.id) ? '#C9A86A' : 'none'} /></button>
          <button onClick={() => sharePlot(plot)} aria-label="Share this plot" className="flex h-12 w-12 items-center justify-center rounded border border-ivory/40"><Share2 size={18} strokeWidth={1.5} /></button>
        </div>
      </aside>
    </div>
  );
}
