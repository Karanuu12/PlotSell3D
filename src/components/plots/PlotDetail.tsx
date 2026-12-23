'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronUp, ChevronDown, Heart, Share2, MessageCircle, Phone } from 'lucide-react';
import { AMENITIES, BUILDER, IS_DEMO_DATA, MANIFEST, PLOTS, STATUS_LABEL, areaLabel, formatAreaDual, type Plot } from '@/config/project';
import { imagesForPlot, whatsappLink } from '@/lib/share';
import { useStore } from '@/store/experience';
import { sharePlot } from '@/components/plots/Sheets';
import ZoomGallery from '@/components/gallery/ZoomGallery';
import BuilderFooter from '@/components/ui/Footer';
import { labelCls, WhatsAppLink } from '@/components/ui/ui';
import FullscreenButton from '@/components/ui/FullscreenButton';
import { sampleDimensionsForPlot } from '@/lib/sampleAmenities';
import { neighboursOf } from '@/lib/neighbours';
import { loadOverridesFromServer } from '@/lib/applyOverrides';

const nearAmenities = (plot: Plot) => AMENITIES.filter(a => a.centroid && Math.hypot(a.centroid.x - plot.centroid.x, a.centroid.y - plot.centroid.y) < 750);

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  if (children == null || children === '') return null;
  return <div className="flex items-baseline justify-between gap-4 py-1.5"><dt className="text-[13px] text-muted">{k}</dt><dd className="text-right text-[15px] chip-num">{children}</dd></div>;
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-t border-hairline px-5 py-4"><h3 className="font-display text-[20px] font-normal">{title}</h3><div className="mt-2">{children}</div></section>;
}

export default function PlotDetail({ plot }: { plot: Plot }) {
  const [expanded, setExpanded] = useState(false);
  const [, setPlotVersion] = useState(0);
  useEffect(() => {
    loadOverridesFromServer();
    const onUpd = () => setPlotVersion(v => v + 1);
    window.addEventListener('plots-updated', onUpd);
    return () => window.removeEventListener('plots-updated', onUpd);
  }, []);
  const { plotImages, general } = useMemo(() => imagesForPlot(plot), [plot]);
  const images = plotImages.length ? plotImages : general;
  const shortlist = useStore(s => s.shortlist), toggleShortlist = useStore(s => s.toggleShortlist);
  const compare = useStore(s => s.compare), toggleCompare = useStore(s => s.toggleCompare);
  const wa = whatsappLink(plot);
  const heroUrl = MANIFEST.hero.srcset[2].url;
  const amenities = nearAmenities(plot);
  const isRec = plot.recommended || plot.featured;

  const panelHead = (
    <div className="px-5 pt-1">
      <div className="flex items-center justify-between">
        <p className={labelCls}>PLOT</p>
        <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? 'Collapse details' : 'Expand details'} className="flex h-11 w-11 items-center justify-center rounded-full lg:hidden">{expanded ? <ChevronDown size={19} /> : <ChevronUp size={19} />}</button>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="font-display text-[40px] font-light leading-none chip-num">{plot.plotNumber}</h1>
        <span className="text-[20px] font-medium chip-num">{areaLabel(plot)}</span>
        <span className={`rounded px-2.5 py-1 text-[15px] font-semibold ${plot.status === 'available' ? 'bg-avail/15 text-avail' : plot.status === 'reserved' ? 'bg-reserved/15 text-reserved' : 'bg-sold/15 text-sold'}`}>{plot.status === 'available' ? '✅ ' : plot.status === 'reserved' ? '❌ ' : ''}{STATUS_LABEL[plot.status]}</span>
        {plot.status === 'reserved' && <span className="w-full text-[14px] text-muted">Oops, already booked 😓</span>}
        {isRec && plot.status !== 'sold' && <span className="rounded border border-champagne px-2 py-0.5 text-[12px] font-semibold text-champagne">Recommended corner plot</span>}
      </div>
      {IS_DEMO_DATA && <p className="mt-1 text-[12px] text-muted">Sample availability — to be confirmed with the developer.</p>}
    </div>
  );

  const panelBody = (
    <div className="lg:pb-4">
      <Section title="Overview">
        <dl>
          <Row k="Area">{formatAreaDual(plot.areaSqFt)}</Row>
          <Row k="Dimensions">{plot.dimensions ?? sampleDimensionsForPlot(plot.plotNumber, plot.areaSqFt)}</Row>
          <Row k="Facing">{[plot.primaryFacing, ...(plot.additionalFacings ?? [])].filter(Boolean).join(', ') || null}</Row>
          <Row k="Front road width">{plot.roadWidthFt ? `${plot.roadWidthFt} ft` : plot.roadWidthMSource ? `${plot.roadWidthMSource} m` : null}</Row>
          <Row k="Corner plot">{plot.cornerPlot ? 'Yes' : 'No'}</Row>
          {plot.priceInr ? <Row k="Price">₹{plot.priceInr.toLocaleString('en-IN')}</Row> : null}
        </dl>
      </Section>
      <Section title="Neighbours">
        <ul>{neighboursOf(plot.plotNumber).map(({ plot: np, ownerSurname }) => (
          <li key={np.id}><Link href={`/plot/${np.plotNumber}`} className="flex min-h-11 items-center justify-between border-b border-hairline text-[15px]"><span>Plot {np.plotNumber}{np.recommended ? ' · Recommended' : ''}</span><span className="text-[13px] text-muted">{STATUS_LABEL[np.status]}{ownerSurname ? ` · ${ownerSurname}` : ''}</span></Link></li>
        ))}</ul>
      </Section>
      {plot.status !== 'available' && <Section title={`This plot is ${STATUS_LABEL[plot.status].toLowerCase()}`}>
        <p className="mb-1 text-[14px]">Similar available plots nearby:</p>
        <ul>{[...PLOTS].filter(p => p.status === 'available').sort((a, b) => Math.hypot(a.centroid.x - plot.centroid.x, a.centroid.y - plot.centroid.y) - Math.hypot(b.centroid.x - plot.centroid.x, b.centroid.y - plot.centroid.y)).slice(0, 3).map(p => (
          <li key={p.id}><Link href={`/plot/${p.plotNumber}`} className="flex min-h-11 items-center justify-between border-b border-hairline text-[15px]"><span>Plot {p.plotNumber}{p.recommended ? ' · Recommended' : ''}</span><span className="text-[13px] text-muted chip-num">{areaLabel(p)}</span></Link></li>
        ))}</ul>
      </Section>}
      <Section title="Location">
        <div className="relative overflow-hidden rounded border border-hairline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroUrl} alt="Masterplan showing this plot's location" className="w-full" loading="lazy" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={plot.enhancedAsset} alt="" className="absolute" style={{ left: `${(plot.crop.left / MANIFEST.hero.width) * 100}%`, top: `${(plot.crop.top / MANIFEST.hero.height) * 100}%`, width: `${(plot.crop.width / MANIFEST.hero.width) * 100}%` }} />
          <span className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-champagne bg-champagne/30" style={{ left: `${(plot.centroid.x / MANIFEST.hero.width) * 100}%`, top: `${(plot.centroid.y / MANIFEST.hero.height) * 100}%` }} aria-hidden />
        </div>
        <p className="mt-2 text-[13px] text-muted">{BUILDER.project.location}. Layout sanction ref: {BUILDER.project.sanctionRef}.</p>
      </Section>
      {amenities.length > 0 && <Section title="Amenities nearby">
        <ul className="grid gap-1">{amenities.map(a => <li key={a.id}><Link href={`/amenity/${a.id}`} className="flex min-h-11 items-center justify-between text-[15px] underline-offset-4 hover:underline"><span>{a.name}{a.use ? ' · Commercial' : ''}</span><span className="text-[13px] text-muted">{a.areaSqFt ? formatAreaDual(a.areaSqFt) : ''}</span></Link></li>)}</ul>
      </Section>}
      <Section title="Documents">
        <p className="text-[14px] leading-relaxed">{BUILDER.project.sanctionRef}. {BUILDER.project.proposalType} at Gat No. 680/1, Akkalkot Gramin, Tal. Akkalkot, Dist. Solapur. Other approval documents and registration details are to be confirmed by the developer.</p>
      </Section>
      <div className="flex items-center gap-2 px-5 py-4">
        <button onClick={() => toggleShortlist(plot.id)} aria-pressed={shortlist.includes(plot.id)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded border border-hairline text-[14px] font-medium"><Heart size={17} strokeWidth={1.5} fill={shortlist.includes(plot.id) ? '#A9853F' : 'none'} /> {shortlist.includes(plot.id) ? 'Shortlisted' : 'Shortlist'}</button>
        <button onClick={() => sharePlot(plot)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded border border-hairline text-[14px] font-medium"><Share2 size={17} strokeWidth={1.5} /> Share</button>
        <button onClick={() => toggleCompare(plot.id)} aria-pressed={compare.includes(plot.id)} className="min-h-11 flex-1 rounded border border-hairline text-[14px] font-medium">Compare{compare.includes(plot.id) ? ' ✓' : ''}</button>
      </div>
      <BuilderFooter />
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-ivory lg:flex-row">
      <FullscreenButton className="bottom-[calc(env(safe-area-inset-bottom)+84px)]" />
      <div className="relative min-h-0 flex-1">
        <Link href={`/?plot=${plot.id}`} className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] z-20 flex h-11 w-11 items-center justify-center rounded border border-hairline bg-ivory/95" aria-label="Back to masterplan"><ArrowLeft size={19} strokeWidth={1.5} /></Link>
        <ZoomGallery images={images} labelPrefix={(g, i) => plotImages.length ? 'Plot surroundings' : 'Nearby'} />
      </div>
      <div className={`flex min-h-0 shrink-0 flex-col bg-ivory transition-[height] duration-300 lg:h-full lg:w-[35%] lg:max-w-[440px] lg:flex-1 lg:border-l lg:border-hairline ${expanded ? 'h-[54dvh]' : 'h-[176px]'} ${plot.status === 'reserved' ? 'saturate-[.6]' : ''}`}>
        <div className="min-h-0 flex-1 overflow-y-auto pt-2">
          {panelHead}
          <div className="lg:hidden">{expanded && panelBody}</div>
          <div className="hidden lg:block">{panelBody}</div>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-hairline bg-ivory px-4 py-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
          <a href={BUILDER.phoneHref} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded border border-charcoal text-[15px] font-medium"><Phone size={17} strokeWidth={1.5} /> Call</a>
          <WhatsAppLink href={wa ?? BUILDER.phoneHref} className="flex-[1.4]">Enquire on WhatsApp</WhatsAppLink>
        </div>
      </div>
    </div>
  );
}
