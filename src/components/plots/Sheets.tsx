'use client';
import React, { useMemo, useState } from 'react';
import { Search, Heart, Share2, X, ChevronRight, MessageCircle } from 'lucide-react';
import { BUILDER, PLOTS, PROJECT, STATUS_LABEL, areaLabel, hasPublicPricing, FEATURES, type Plot } from '@/config/project';
import { useStore } from '@/store/experience';
import { Sheet, PrimaryButton, SecondaryButton, TextButton, Chip, labelCls, IconButton } from '@/components/ui/ui';
import { rankPlots, featuredPlots, type Prefs } from '@/lib/recommendation';
import { whatsappLink, plotUrl } from '@/lib/share';
import { exactPlotNumber, searchPlots } from '@/lib/searchPlots';
import { useRouter } from 'next/navigation';

export function OpenPlotButton({ plotNumber }: { plotNumber: number }) {
  const router = useRouter();
  return (
    <button onClick={() => { close(); router.push(`/plot/${plotNumber}`); }}
      className="mt-2 flex min-h-12 w-full items-center justify-center rounded bg-charcoal px-4 text-[15px] font-medium text-ivory">
      Open Plot {plotNumber} photos →
    </button>
  );
}

// Dynamic-import consumers should lazy load this module (see Experience).
export const close = () => useStore.getState().setSheet(null);
export const pickPlot = (id: string) => { useStore.getState().setSheet(null); (window as any).__plotsell3d?.selectPlot(id); };

export function statusLine(p: Plot) { return STATUS_LABEL[p.status]; }
export function PlotRow({ p, onPick, openPhotos }: { p: Plot; onPick?: () => void; openPhotos?: boolean }) {
  const { shortlist, toggleShortlist, compare, toggleCompare } = useStore.getState();
  const [tick, setTick] = useState(0);
  const router = useRouter();
  return (
    <div className="flex items-center gap-3 border-b border-hairline py-3">
      <button className="min-w-0 flex-1 text-left" onClick={() => { if (openPhotos) { close(); router.push(`/plot/${p.plotNumber}`); } else { pickPlot(p.id); onPick?.(); } }}>
        <span className="font-display text-[20px]">Plot {p.plotNumber}</span>
        <span className="block truncate text-[13px] text-muted">{areaLabel(p)}{p.primaryFacing ? ` · ${p.primaryFacing} facing` : ''} · {statusLine(p)}{p.featured ? ' · Featured' : ''}</span>
      </button>
      <IconButton label={shortlist.includes(p.id) ? `Remove Plot ${p.plotNumber} from shortlist` : `Shortlist Plot ${p.plotNumber}`} onClick={() => { toggleShortlist(p.id); setTick(tick + 1); }} aria-pressed={shortlist.includes(p.id)}>
        <Heart size={18} strokeWidth={1.5} fill={shortlist.includes(p.id) ? '#A9853F' : 'none'} />
      </IconButton>
      <IconButton label={compare.includes(p.id) ? `Remove Plot ${p.plotNumber} from compare` : `Add Plot ${p.plotNumber} to compare`} onClick={() => { toggleCompare(p.id); setTick(tick + 1); }} aria-pressed={compare.includes(p.id)}><span className="text-[11px] font-semibold">CMP</span></IconButton>
    </div>
  );
}

export function PlotListSheet() {
  const [q, setQ] = useState('');
  const router = useRouter();
  const exact = exactPlotNumber(q);
  const list = q.trim() ? searchPlots(q, 40) : PLOTS;
  return <Sheet title="All plots" onClose={close} tall>
    <form onSubmit={(e) => { e.preventDefault(); if (exact) { close(); router.push(`/plot/${exact.plotNumber}`); } }}>
      <label className={labelCls} htmlFor="plot-search">SEARCH PLOTS</label>
      <input id="plot-search" value={q} onChange={e => setQ(e.target.value)} placeholder="e.g. 24, east facing, available…" className="mt-2 min-h-12 w-full rounded border border-hairline bg-transparent px-3" />
    </form>
    {exact && <OpenPlotButton plotNumber={exact.plotNumber} />}
    {q.trim() && !exact && <p className="mt-3 text-sm text-muted">Similar plots for “{q.trim()}”:</p>}
    <p className="mt-3 text-sm text-muted">{list.length} plots</p>
    {list.map(p => <PlotRow key={p.id} p={p} openPhotos />)}
  </Sheet>;
}

export function FiltersSheet() {
  const router = useRouter();
  const { filterIds, setFilterIds, setRecommended, recommendedIds } = useStore.getState();
  const [q, setQ] = useState(''); const [statuses, setStatuses] = useState<string[]>([]);
  const [corner, setCorner] = useState<boolean | null>(null); const [featuredOnly, setFeaturedOnly] = useState(false);
  const [facings, setFacings] = useState<string[]>([]);
  const [showRecommended, setShowRecommended] = useState(recommendedIds.length > 0);
  const has = (k: keyof Plot) => PLOTS.some(p => p[k] != null && p[k] !== false);
  const matching = useMemo(() => PLOTS.filter(p => {
    if (q && !String(p.plotNumber).includes(q.replace(/\D/g, ''))) return false;
    if (statuses.length && !statuses.includes(p.status)) return false;
    if (corner != null && p.cornerPlot !== corner) return false;
    if (featuredOnly && !p.featured) return false;
    if (facings.length && !(p.primaryFacing && facings.includes(p.primaryFacing)) && !p.additionalFacings.some(f => facings.includes(f))) return false;
    return true;
  }), [q, statuses, corner, featuredOnly, facings]);
  const anyFilter = q || statuses.length || corner != null || featuredOnly || facings.length;
  const apply = () => { setFilterIds(anyFilter ? matching.map(p => p.id) : null); setRecommended(showRecommended ? recommendedIds : []); close(); };
  const exact = exactPlotNumber(q);
  const suggestions = q.trim() && !exact ? searchPlots(q, 6) : [];
  return <Sheet title="Search & filters" onClose={close}>
    <form onSubmit={(e) => { e.preventDefault(); if (exact) { close(); router.push(`/plot/${exact.plotNumber}`); } }}>
      <label className={labelCls} htmlFor="f-num">SEARCH PLOTS</label>
      <input id="f-num" value={q} onChange={e => setQ(e.target.value)} placeholder="e.g. 24, east facing, available…" className="mt-2 min-h-12 w-full rounded border border-hairline bg-transparent px-3" />
    </form>
    {exact && <OpenPlotButton plotNumber={exact.plotNumber} />}
    {suggestions.map(p => <PlotRow key={p.id} p={p} openPhotos />)}
    <p className={`${labelCls} mt-5`}>AVAILABILITY</p>
    <div className="mt-2 flex flex-wrap gap-2">{(['available', 'reserved'] as const).map(s => (
      <Chip key={s} active={statuses.includes(s)} onClick={() => setStatuses(statuses.includes(s) ? statuses.filter(x => x !== s) : [...statuses, s])}>{STATUS_LABEL[s]}</Chip>))}
    </div>
    {has('cornerPlot') && <><p className={`${labelCls} mt-5`}>CORNER PLOT</p><div className="mt-2 flex gap-2">
      <Chip active={corner === true} onClick={() => setCorner(corner === true ? null : true)}>Corner only</Chip>
      <Chip active={corner === false} onClick={() => setCorner(corner === false ? null : false)}>Non-corner</Chip></div></>}
    {has('primaryFacing') && <><p className={`${labelCls} mt-5`}>FACING</p><div className="mt-2 flex flex-wrap gap-2">
      {FACINGS.filter(f => PLOTS.some(p => p.primaryFacing === f || p.additionalFacings.includes(f))).map(f => (
        <Chip key={f} active={facings.includes(f)} onClick={() => setFacings(facings.includes(f) ? facings.filter(x => x !== f) : [...facings, f])}>{f}</Chip>))}
    </div></>}
    {FEATURES.featuredPlots && <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
      <span className="text-[15px]">Featured plots only</span>
      <button role="switch" aria-checked={featuredOnly} aria-label="Featured plots only" onClick={() => setFeaturedOnly(!featuredOnly)} className={`h-8 w-13 rounded-full border border-hairline p-0.5 ${featuredOnly ? 'bg-charcoal' : 'bg-ivory-2'}`} style={{ width: 52 }}><span className={`block h-6 w-6 rounded-full bg-ivory transition-transform ${featuredOnly ? 'translate-x-5 bg-ivory' : ''}`} /></button>
    </div>}
    <div className="mt-3 flex items-center justify-between">
      <span className="text-[15px]">Recommended plots</span>
      <button role="switch" aria-checked={showRecommended} aria-label="Show recommended plots" onClick={() => setShowRecommended(!showRecommended)} className={`h-8 rounded-full border border-hairline p-0.5 ${showRecommended ? 'bg-charcoal' : 'bg-ivory-2'}`} style={{ width: 52 }}><span className={`block h-6 w-6 rounded-full bg-ivory transition-transform ${showRecommended ? 'translate-x-5.5' : ''}`} style={{ transform: showRecommended ? 'translateX(20px)' : 'none' }} /></button>
    </div>
    <p className="mt-2 text-[13px] text-muted">Unsupported filters are hidden until verified plot data is provided.</p>
    <div className="sticky bottom-0 mt-6 flex items-center gap-3 bg-ivory pb-1 pt-3">
      <PrimaryButton onClick={apply} className="flex-1">Show {anyFilter ? matching.length : PLOTS.length} plots</PrimaryButton>
      <TextButton onClick={() => { setQ(''); setStatuses([]); setCorner(null); setFeaturedOnly(false); setFacings([]); setFilterIds(null); }}>Reset</TextButton>
    </div>
    {filterIds && <><p className={`${labelCls} mt-5`}>MATCHING PLOTS</p>{matching.slice(0, 40).map(p => <PlotRow key={p.id} p={p} />)}</>}
  </Sheet>;
}
const FACINGS = ['East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West'];
export function FinderSheet() {
  const stepDefs: { key: string; q: string; options: { label: string; value: any }[] }[] = [];
  if (PLOTS.some(p => p.areaSqFt != null)) stepDefs.push({ key: 'area', q: 'Preferred area?', options: [{ label: 'Up to 1,500 sq ft', value: { minArea: undefined, maxArea: 1500 } }, { label: '1,500 – 2,500 sq ft', value: { minArea: 1500, maxArea: 2500 } }, { label: '2,500 sq ft and above', value: { minArea: 2500, maxArea: undefined } }] });
  if (PLOTS.some(p => p.primaryFacing)) stepDefs.push({ key: 'facing', q: 'Preferred facing?', options: FACINGS.map(f => ({ label: f, value: f })) });
  if (hasPublicPricing) stepDefs.push({ key: 'budget', q: 'Preferred budget?', options: [{ label: 'Under ₹50 lakh', value: 5000000 }, { label: '₹50 – 1 crore', value: 10000000 }, { label: 'Above ₹1 crore', value: undefined }] });
  if (PLOTS.some(p => p.cornerPlot != null)) stepDefs.push({ key: 'corner', q: 'Corner plot?', options: [{ label: 'Corner preferred', value: true }, { label: 'No preference', value: undefined }] });
  if (PLOTS.some(p => p.roadWidthFt != null)) stepDefs.push({ key: 'road', q: 'Preferred road width?', options: [{ label: '9 m and above', value: 30 }, { label: '12 m', value: 40 }, { label: 'No preference', value: undefined }] });
  const [step, setStep] = useState(0); const [prefs, setPrefs] = useState<Prefs>({}); const [done, setDone] = useState(false);
  const setRecommended = useStore(s => s.setRecommended);
  const results = useMemo(() => done ? rankPlots(prefs) : [], [done, prefs]);
  const applyPref = (key: string, v: any) => {
    setPrefs(p => {
      const n = { ...p };
      if (key === 'area') { n.minArea = v.minArea; n.maxArea = v.maxArea; }
      else if (key === 'facing') n.facing = v;
      else if (key === 'budget') n.maxBudgetInr = v;
      else if (key === 'corner') n.corner = v;
      else if (key === 'road') n.minRoadWidth = v;
      return n;
    });
  };
  const finish = () => { const r = rankPlots(prefs); setRecommended(r); setDone(true); };
  if (!stepDefs.length) return <Sheet title="Find my ideal plot" onClose={close}><p className="text-[15px] leading-relaxed">Plot preferences need verified area, facing and availability data from the developer. That information has not been provided yet, so recommendations are unavailable.</p><p className="mt-3 text-sm text-muted">You can still browse and search all plots on the masterplan.</p></Sheet>;
  if (done) return <Sheet title="Your matches" onClose={close} tall>
    {results.length === 0 ? <p className="text-[15px]">No available plots match those preferences with the data currently verified.</p> :
      results.map(r => { const p = PLOTS.find(x => x.id === r.id)!; return <div key={r.id}><PlotRow p={p} /><p className="pb-2 text-[13px] text-muted">{r.reasons.join(' · ')}</p></div>; })}
    <SecondaryButton className="mt-4 w-full" onClick={close}>Done</SecondaryButton></Sheet>;
  const def = stepDefs[step];
  return <Sheet title="Find my ideal plot" onClose={close}>
    <div className="flex items-center justify-between"><span className="text-sm text-muted">{step + 1} of {stepDefs.length}</span>
      <span className="flex gap-1.5">{stepDefs.map((_, i) => <span key={i} className={`h-1.5 w-5 rounded ${i <= step ? 'bg-charcoal' : 'bg-hairline'}`} />)}</span></div>
    <h3 className="mt-4 font-display text-[26px] font-normal">{def.q}</h3>
    <div className="mt-4 grid gap-2">{def.options.map(o => <button key={o.label} onClick={() => applyPref(def.key, o.value)} className="min-h-12 rounded border border-hairline px-4 text-left text-[15px] active:bg-ivory-2">{o.label}</button>)}</div>
    <div className="mt-5 flex items-center justify-between">
      <TextButton onClick={() => step === 0 ? close() : setStep(step - 1)}>{step === 0 ? 'Cancel' : 'Back'}</TextButton>
      <TextButton onClick={() => step === stepDefs.length - 1 ? finish() : setStep(step + 1)}>Skip</TextButton>
      <PrimaryButton style={{ width: 'auto' }} onClick={() => step === stepDefs.length - 1 ? finish() : setStep(step + 1)}>{step === stepDefs.length - 1 ? 'See matches' : 'Continue'}</PrimaryButton>
    </div>
  </Sheet>;
}

export function ShortlistSheet() {
  const shortlist = useStore(s => s.shortlist);
  const list = shortlist.map(id => PLOTS.find(p => p.id === id)).filter(Boolean) as Plot[];
  return <Sheet title="Shortlisted plots" onClose={close} tall>
    {list.length === 0 ? <p className="text-[15px] text-muted">No plots shortlisted yet. Tap the heart on any plot to add it here.</p> : list.map(p => <PlotRow key={p.id} p={p} />)}
  </Sheet>;
}
export function CompareSheet() {
  const compare = useStore(s => s.compare);
  const list = compare.map(id => PLOTS.find(p => p.id === id)).filter(Boolean) as Plot[];
  const rows: [string, (p: Plot) => string][] = [
    ['Area', p => areaLabel(p)], ['Facing', p => p.primaryFacing ?? 'To be confirmed'],
    ['Availability', p => STATUS_LABEL[p.status]], ['Road width', p => p.roadWidthFt ? `${p.roadWidthFt} ft` : 'To be confirmed'],
    ['Corner', p => p.cornerPlot == null ? 'To be confirmed' : p.cornerPlot ? 'Yes' : 'No'],
  ];
  return <Sheet title="Compare plots" onClose={close} tall>
    {list.length < 2 ? <p className="text-[15px] text-muted">Add at least two plots using CMP on a plot row or in the plot details.</p> : (
      <div className="overflow-x-auto"><table className="w-full text-left text-[14px]">
        <thead><tr><th className="py-2 pr-2 font-medium text-muted" /><th /><>{list.map(p => <th key={p.id} className="px-2 py-2 font-display text-[18px] font-normal">Plot {p.plotNumber}</th>)}</></tr></thead>
        <tbody>{rows.map(([k, fn]) => <tr key={k} className="border-t border-hairline"><td className="py-2.5 pr-2 text-muted">{k}</td>{list.map(p => <td key={p.id} className="px-2 py-2.5 chip-num">{fn(p)}</td>)}</tr>)}</tbody>
      </table></div>)}
  </Sheet>;
}

export function EnquirySheet({ plot }: { plot?: Plot | null }) {
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [date, setDate] = useState('');
  const [msg, setMsg] = useState(''); const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'error' | 'unconfigured'>('idle'); const [errText, setErrText] = useState('');
  const wa = plot ? whatsappLink(plot) : null;
  const submit = async () => {
    setStatus('sending');
    try {
      const res = await fetch(PROJECT.enquiryEndpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, phone, preferredDate: date || undefined, message: msg, plotId: plot?.id ?? null }) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 503) { setStatus('unconfigured'); setErrText(j.error || 'Enquiry delivery is not configured yet.'); return; }
      if (!res.ok) { setStatus('error'); setErrText(j.error || 'Please check the details and try again.'); return; }
      setStatus('ok');
    } catch { setStatus('error'); setErrText('Could not submit. Please try again or use WhatsApp.'); }
  };
  return <Sheet title="Schedule a site visit" onClose={close}>
    {plot && <p className="rounded bg-ivory-2 px-3 py-2 text-[14px]">Plot {plot.plotNumber} · {areaLabel(plot)} · {STATUS_LABEL[plot.status]}</p>}
    <div className="mt-4 grid gap-3">
      <div><label className={labelCls} htmlFor="enq-name">NAME *</label><input id="enq-name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="mt-1.5 min-h-12 w-full rounded border border-hairline bg-transparent px-3" /></div>
      <div><label className={labelCls} htmlFor="enq-phone">PHONE *</label><input id="enq-phone" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" className="mt-1.5 min-h-12 w-full rounded border border-hairline bg-transparent px-3" /></div>
      <div><label className={labelCls} htmlFor="enq-date">PREFERRED DATE (OPTIONAL)</label><input id="enq-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1.5 min-h-12 w-full rounded border border-hairline bg-transparent px-3" /></div>
      <div><label className={labelCls} htmlFor="enq-msg">MESSAGE (OPTIONAL)</label><textarea id="enq-msg" value={msg} onChange={e => setMsg(e.target.value)} rows={3} className="mt-1.5 w-full rounded border border-hairline bg-transparent px-3 py-2" /></div>
    </div>
    {status === 'ok' && <p className="mt-4 rounded bg-ivory-2 px-3 py-2 text-[14px]">Thank you. Your enquiry reference is {''}recorded — the developer will contact you. <span className="text-muted">(Reservation is not confirmed by this enquiry.)</span></p>}
    {status === 'unconfigured' && <p className="mt-4 rounded bg-ivory-2 px-3 py-2 text-[14px]">{errText}</p>}
    {status === 'error' && <p className="mt-4 text-[14px] text-[#8B3A2A]" role="alert">{errText}</p>}
    <PrimaryButton className="mt-5" disabled={!name.trim() || phone.replace(/\D/g, '').length < 10 || status === 'sending'} onClick={submit}>{status === 'sending' ? 'Sending…' : 'Request site visit'}</PrimaryButton>
    {wa ? <a href={wa} target="_blank" rel="noreferrer" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded border border-hairline text-[15px] font-medium"><MessageCircle size={18} strokeWidth={1.5} /> Enquire on WhatsApp</a>
      : <p className="mt-3 text-center text-[13px] text-muted">WhatsApp number to be configured by the developer.</p>}
    <p className="mt-3 text-[12px] leading-relaxed text-muted">By submitting, you agree to be contacted about this plot. An enquiry or reservation request is not a confirmed reservation.</p>
  </Sheet>;
}

export function InfoSheet() {
  const featured = featuredPlots();
  return <Sheet title="Project information" onClose={close} tall>
    <dl className="grid gap-4 text-[15px]">
      <div><dt className={labelCls}>DEVELOPER</dt><dd className="mt-1">{PROJECT.builderName} — {BUILDER.tagline}</dd></div>
      <div><dt className={labelCls}>CONTACT</dt><dd className="mt-1"><a className="underline" href={BUILDER.phoneHref}>{BUILDER.phoneDisplay}</a> · <a className="underline" href={`mailto:${BUILDER.email}`}>{BUILDER.email}</a></dd></div>
      <div><dt className={labelCls}>OFFICE</dt><dd className="mt-1">{BUILDER.address}</dd></div>
      <div><dt className={labelCls}>WEBSITE</dt><dd className="mt-1"><a className="underline" href={BUILDER.website} target="_blank" rel="noreferrer">sanmitradevelopers.co.in</a></dd></div>
      <div><dt className={labelCls}>PROJECT</dt><dd className="mt-1">{PROJECT.projectName} (temporary name — to be confirmed)</dd></div>
      <div><dt className={labelCls}>PLOTS</dt><dd className="mt-1 chip-num">{PLOTS.length} plots · areas shown in square feet</dd></div>
      <div><dt className={labelCls}>AMENITIES</dt><dd className="mt-1">{PROJECT.amenities.length ? PROJECT.amenities.map(a => `${a.name} (${a.status.replace('_', ' ')})`).join(', ') : 'Amenity information to be confirmed by the developer.'}</dd></div>
      <div><dt className={labelCls}>REGISTRATION</dt><dd className="mt-1">{PROJECT.registration ? `${PROJECT.registration.label}: ${PROJECT.registration.value}` : 'Registration information to be confirmed.'}</dd></div>
      {PROJECT.location && <div><dt className={labelCls}>LOCATION</dt><dd className="mt-1"><a className="underline" href={PROJECT.location.url} target="_blank" rel="noreferrer">{PROJECT.location.label}</a></dd></div>}
    </dl>
    {featured.length > 0 && <><p className={`${labelCls} mt-6`}>DEVELOPER'S PICKS</p>{featured.map(p => <PlotRow key={p.id} p={p} />)}</>}
    <p className="mt-6 text-[13px] leading-relaxed text-muted">Masterplan and gallery imagery are architectural visualisations unless labelled as site photographs. Availability shown here is a snapshot and should be confirmed with the developer.</p>
  </Sheet>;
}

export function MenuSheet({ openGallery }: { openGallery: () => void }) {
  const router = useRouter();
  const setSheet = useStore(s => s.setSheet);
  const items: [string, () => void][] = [
    ['Masterplan', close], ['Find my ideal plot', () => setSheet('finder')], ['All plots', () => setSheet('plots')],
    ['Site gallery', () => { close(); openGallery(); }], ['Shortlisted plots', () => setSheet('shortlist')],
    ['Compare plots', () => setSheet('compare')], ['Project information', () => setSheet('info')], ['Contact / site visit', () => setSheet('enquiry')], ['Admin / Executive panel', () => { close(); router.push('/admin'); }],
  ];
  return <Sheet title={PROJECT.builderName} onClose={close}>
    {items.map(([label, fn]) => <button key={label} onClick={fn} className="flex min-h-12 w-full items-center justify-between border-b border-hairline text-left text-[16px]">{label}<ChevronRight size={17} strokeWidth={1.5} className="text-muted" /></button>)}
    <p className="mt-4 text-[13px] text-muted">Share this project: <button className="underline" onClick={async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname); } catch {} }}>Copy link</button></p>
  </Sheet>;
}

export async function sharePlot(plot: Plot) {
  const url = plotUrl(plot.id); const text = `Plot ${plot.plotNumber} at ${PROJECT.projectName} — ${areaLabel(plot)}, ${STATUS_LABEL[plot.status]}`;
  if (navigator.share) { try { await navigator.share({ title: text, url }); return; } catch { /* fall through */ } }
  try { await navigator.clipboard.writeText(url); } catch {}
}
export { Search, Share2, X };
