import { BUILDER } from '@/config/project';
import { Phone, Mail, Globe, MapPin } from 'lucide-react';

export default function BuilderFooter() {
  return (
    <footer className="border-t border-hairline bg-ivory px-5 py-8 text-[14px] leading-relaxed text-charcoal">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BUILDER.logo} alt="Sanmitra Developers logo" className="h-10 w-auto" />
        <div>
          <p className="font-display text-[18px] leading-tight">Sanmitra Developers</p>
          <p className="text-[12px] text-muted">{BUILDER.tagline} · {BUILDER.customers}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-2.5">
        <a href={BUILDER.phoneHref} className="flex min-h-11 items-center gap-2.5"><Phone size={16} strokeWidth={1.5} /> {BUILDER.phoneDisplay}</a>
        <a href={`mailto:${BUILDER.email}`} className="flex min-h-11 items-center gap-2.5 break-all"><Mail size={16} strokeWidth={1.5} /> {BUILDER.email}</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${BUILDER.name}, ${BUILDER.address}`)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-start gap-2.5"><MapPin size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" /> <span>{BUILDER.address}</span></a>
        <a href={BUILDER.website} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2.5"><Globe size={16} strokeWidth={1.5} /> sanmitradevelopers.co.in</a>
      </div>
      <p className="mt-5 border-t border-hairline pt-4 text-[12px] leading-relaxed text-muted">
        © {new Date().getFullYear()} Sanmitra Developers. {BUILDER.project.sanctionRef}. Images are architectural visualisations unless labelled as site photographs. Availability shown as sample data must be confirmed with the developer. This website does not constitute a confirmed reservation.
      </p>
      <p className="mt-1 text-[12px] text-muted">{BUILDER.credit}</p>
    </footer>
  );
}
