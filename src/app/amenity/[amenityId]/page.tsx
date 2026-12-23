'use client';
import { use, useMemo } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Phone, MessageCircle } from 'lucide-react';
import { AMENITY_BY_ID, BUILDER, MANIFEST, PLOTS, areaLabel, formatAreaDual } from '@/config/project';
import ZoomGallery from '@/components/gallery/ZoomGallery';
import BuilderFooter from '@/components/ui/Footer';
import { WhatsAppLink } from '@/components/ui/ui';
import FullscreenButton from '@/components/ui/FullscreenButton';

export default function AmenityPage({ params }: { params: Promise<{ amenityId: string }> }) {
  const { amenityId } = use(params);
  const a = AMENITY_BY_ID.get(amenityId);
  if (!a) notFound();
  const images = useMemo(() => (a!.images || []).map(id => MANIFEST.gallery.find((g: any) => g.imageId === id)).filter(Boolean), [a]);
  const nearby = [...PLOTS].filter(p => a!.centroid && Math.hypot(p.centroid.x - a!.centroid.x, p.centroid.y - a!.centroid.y) < 900)
    .sort((x, y) => Math.hypot(x.centroid.x - a!.centroid!.x, x.centroid.y - a!.centroid!.y) - Math.hypot(y.centroid.x - a!.centroid!.x, y.centroid.y - a!.centroid!.y)).slice(0, 8);
  const wa = `https://wa.me/${BUILDER.whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${BUILDER.project.nameShort} (Amenity: ${a!.name}). Please share details.`)}`;
  return (
    <div className="flex h-[100dvh] flex-col bg-ivory lg:flex-row">
      <FullscreenButton className="bottom-[calc(env(safe-area-inset-bottom)+84px)]" />
      <div className="relative h-[44dvh] shrink-0 lg:h-auto lg:flex-1">
        <Link href="/" className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] z-20 flex h-11 w-11 items-center justify-center rounded border border-hairline bg-ivory/95" aria-label="Back to masterplan"><ArrowLeft size={19} strokeWidth={1.5} /></Link>
        <ZoomGallery images={images} labelPrefix={() => a!.name} />
      </div>
      <aside className="flex min-h-0 flex-1 flex-col bg-ivory lg:w-[35%] lg:max-w-[440px] lg:flex-none lg:border-l lg:border-hairline">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-5 py-5">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-muted">AMENITY</p>
            <h1 className="mt-1 font-display text-[34px] font-light leading-tight">{a!.name}</h1>
            {a!.use && <p className="mt-1 inline-block rounded border border-champagne px-2 py-0.5 text-[12px] font-semibold text-champagne">{a!.use} use</p>}
            {a!.areaSqFt && <p className="mt-1 text-[17px] chip-num">{formatAreaDual(a!.areaSqFt)}</p>}
            <p className="mt-3 text-[15px] leading-relaxed">{a!.description}</p>
            {nearby.length > 0 && <>
              <h2 className="mt-5 font-display text-[20px]">Nearby plots</h2>
              <ul className="mt-1">{nearby.map(p => (
                <li key={p.id}><Link href={`/plot/${p.plotNumber}`} className="flex min-h-11 items-center justify-between border-b border-hairline text-[15px]"><span>Plot {p.plotNumber}</span><span className="text-[13px] text-muted chip-num">{areaLabel(p)}</span></Link></li>
              ))}</ul>
            </>}
          </div>
          <BuilderFooter />
        </div>
        <div className="flex shrink-0 gap-2 border-t border-hairline bg-ivory px-4 py-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
          <a href={BUILDER.phoneHref} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded border border-charcoal text-[15px] font-medium"><Phone size={17} strokeWidth={1.5} /> Call</a>
          <WhatsAppLink href={wa} className="flex-[1.4]">Enquire on WhatsApp</WhatsAppLink>
        </div>
      </aside>
    </div>
  );
}
