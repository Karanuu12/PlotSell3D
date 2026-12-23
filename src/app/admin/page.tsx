'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, LogOut, RotateCcw, Save, Check } from 'lucide-react';
import { PLOTS, STATUS_LABEL, areaLabel } from '@/config/project';
import { applyOverrides } from '@/lib/applyOverrides';
import { PrimaryButton, SecondaryButton, TextButton, labelCls, Spinner } from '@/components/ui/ui';
import FullscreenButton from '@/components/ui/FullscreenButton';

type Role = 'admin' | 'executive' | null;
const inputCls = 'mt-1 min-h-12 w-full rounded border border-hairline bg-transparent px-3';
const FACINGS = ['', 'East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West'];

export default function AdminPage() {
  const [role, setRole] = useState<Role>(null);
  const [checked, setChecked] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  // bulk form (empty = keep existing)
  const [fStatus, setFStatus] = useState('');
  const [fArea, setFArea] = useState('');
  const [fDims, setFDims] = useState('');
  const [fFacing, setFFacing] = useState('');
  const [fRoad, setFRoad] = useState('');
  const [fCorner, setFCorner] = useState('');
  const [fRec, setFRec] = useState('');
  const [fPrice, setFPrice] = useState('');
  const [fSurname, setFSurname] = useState('');

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(j => setRole(j.role)).catch(() => {}).finally(() => setChecked(true));
    fetch('/api/plots', { cache: 'no-store' }).then(r => r.json()).then(j => { if (Array.isArray(j.plots)) { applyOverrides(j.plots); setVersion(v => v + 1); } }).catch(() => {});
  }, []);

  const [busy, setBusy] = useState(false);
  const login = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; setBusy(true); setLoginError('');
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setLoginError(j.error || 'Login failed'); return; }
      setRole(j.role); setPassword('');
    } catch { setLoginError('Could not reach the server. Please retry.'); }
    finally { setBusy(false); }
  };
  const logout = async () => { await fetch('/api/auth/login', { method: 'DELETE' }); setRole(null); };

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return PLOTS.filter(p => !t || String(p.plotNumber).includes(t) || STATUS_LABEL[p.status].toLowerCase().includes(t) || (p.primaryFacing || '').toLowerCase().includes(t));
  }, [q, version]);

  const toggle = (id: string) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const save = async () => {
    if (busy) return;
    if (!selected.size) { setMsg('Select at least one plot first.'); return; }
    const base: Record<string, unknown> = {};
    if (fStatus) base.status = fStatus;
    if (fArea) base.areaSqFt = Number(fArea);
    if (fDims) base.dimensions = fDims;
    if (fFacing) base.facing = fFacing;
    if (fRoad) base.roadWidthFt = Number(fRoad);
    if (fCorner !== '') base.cornerPlot = fCorner === 'true';
    if (fRec !== '') base.recommended = fRec === 'true';
    if (fPrice) base.priceInr = Number(fPrice);
    if (fSurname) base.ownerSurname = fSurname;
    if (!Object.keys(base).length) { setMsg('Fill at least one field to change.'); return; }
    const updates = [...selected].map(id => ({ id, ...base }));
    setBusy(true);
    try {
      const res = await fetch('/api/admin/plots', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ updates }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(j.error || 'Save failed'); return; }
      if (Array.isArray(j.plots)) applyOverrides(j.plots);
      setVersion(v => v + 1);
      setMsg(`Saved ${updates.length} plot${updates.length > 1 ? 's' : ''} — live page updated.`);
    } catch { setMsg('Could not reach the server. Please retry.'); }
    finally { setBusy(false); }
  };

  const reset = async () => {
    if (!confirm('Reset ALL overrides back to the PDF demo data?')) return;
    const res = await fetch('/api/admin/reset', { method: 'POST' });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(j.error || 'Reset failed'); return; }
    if (Array.isArray(j.plots)) applyOverrides(j.plots);
    setVersion(v => v + 1); setMsg('Demo data restored.');
  };

  if (checked && !role) return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-10">
      <FullscreenButton />
      <p className={labelCls}>SANMITRA DEVELOPERS</p>
      <h1 className="mt-1 font-display text-[34px] font-light">Panel login</h1>
      <p className="mt-1 text-sm text-muted">Admin and Executive panels use the same editor. Admin additionally can reset data.</p>
      <form onSubmit={login} className="mt-6 grid gap-4">
        <div><label className={labelCls} htmlFor="adm-user">USERNAME</label><input id="adm-user" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" className={inputCls} placeholder="admin / executive" /></div>
        <div><label className={labelCls} htmlFor="adm-pass">PASSWORD</label><input id="adm-pass" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" className={inputCls} /></div>
        {loginError && <p role="alert" className="text-[14px] text-[#8B3A2A]">{loginError}</p>}
        <PrimaryButton disabled={busy || !username || !password}>{busy ? <><Spinner className="mr-2 h-4 w-4 border-white/40 border-t-white" /> Logging in…</> : <><Lock size={16} strokeWidth={1.5} className="mr-2" /> Login</>}</PrimaryButton>
      </form>
      <p className="mt-4 text-[12px] leading-relaxed text-muted">Demo passwords until env vars are set: <code>admin123</code> / <code>executive123</code>. Before production set <code>ADMIN_PASSWORD</code>, <code>EXECUTIVE_PASSWORD</code> and <code>ADMIN_SECRET</code> in the server environment.</p>
      <Link href="/" className="mt-6 text-[14px] underline underline-offset-4">← Back to masterplan</Link>
    </main>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 pb-16">
      <FullscreenButton />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={labelCls}>{role === 'admin' ? 'ADMIN PANEL' : 'EXECUTIVE PANEL'}</p>
          <h1 className="font-display text-[32px] font-light">Plot control</h1>
          <p className="text-sm text-muted">Select plots (tick boxes, or search then “Select shown”), fill fields, Save — changes apply to the live page immediately.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="flex min-h-11 items-center rounded border border-hairline px-3 text-[14px] font-medium">View live site</Link>
          <button onClick={logout} className="flex min-h-11 items-center gap-1.5 rounded border border-hairline px-3 text-[14px] font-medium"><LogOut size={15} strokeWidth={1.5} /> Logout</button>
        </div>
      </div>
      {msg && <p role="status" className="mt-4 rounded bg-ivory-2 px-3 py-2 text-[14px]">{msg}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section aria-label="Plots">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search plot number, status, facing…" aria-label="Search plots" className={inputCls} />
          <div className="mt-2 flex flex-wrap gap-2">
            <TextButton onClick={() => setSelected(new Set(list.map(p => p.id)))}>Select shown ({list.length})</TextButton>
            <TextButton onClick={() => setSelected(new Set())}>Clear ({selected.size} selected)</TextButton>
            {role === 'admin' && <TextButton onClick={reset}><RotateCcw size={14} className="mr-1 inline" /> Reset all data</TextButton>}
          </div>
          <ul className="mt-2 divide-y divide-hairline">
            {list.map(p => (
              <li key={p.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="h-5 w-5 shrink-0" aria-label={`Select plot ${p.plotNumber}`} />
                  <span className="min-w-0 flex-1">
                    <span className="font-display text-[19px]">Plot {p.plotNumber}</span>
                    <span className="block truncate text-[13px] text-muted">{areaLabel(p)}{p.primaryFacing ? ` · ${p.primaryFacing}` : ''} · {STATUS_LABEL[p.status]}{(p as any).priceInr ? ` · ₹${(p as any).priceInr.toLocaleString('en-IN')}` : ''}{(p as any).ownerSurname ? ` · ${(p as any).ownerSurname}` : ''}</span>
                  </span>
                  {p.recommended && <span className="rounded border border-[#FF7600] px-1.5 py-0.5 text-[11px] font-semibold text-[#FF7600]">REC</span>}
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Edit selected plots" className="h-fit rounded border border-hairline bg-ivory p-4 lg:sticky lg:top-4">
          <h2 className="font-display text-[22px]">Edit selected <span className="chip-num">({selected.size})</span></h2>
          <div className="mt-3 grid gap-3">
            <div><label className={labelCls} htmlFor="e-status">STATUS</label><select id="e-status" value={fStatus} onChange={e => setFStatus(e.target.value)} className={inputCls}><option value="">— keep —</option><option value="available">Available</option><option value="reserved">Booked</option><option value="sold">Sold</option><option value="unknown">Unknown</option></select></div>
            <div><label className={labelCls} htmlFor="e-area">AREA (SQ FT)</label><input id="e-area" inputMode="numeric" value={fArea} onChange={e => setFArea(e.target.value)} placeholder="— keep —" className={inputCls} /></div>
            <div><label className={labelCls} htmlFor="e-dims">DIMENSIONS (e.g. 30 × 40 ft)</label><input id="e-dims" value={fDims} onChange={e => setFDims(e.target.value)} placeholder="— keep —" className={inputCls} /></div>
            <div><label className={labelCls} htmlFor="e-facing">FACING</label><select id="e-facing" value={fFacing} onChange={e => setFFacing(e.target.value)} className={inputCls}>{FACINGS.map(f => <option key={f || 'keep'} value={f}>{f || '— keep —'}</option>)}</select></div>
            <div><label className={labelCls} htmlFor="e-road">ROAD WIDTH (FT)</label><input id="e-road" inputMode="numeric" value={fRoad} onChange={e => setFRoad(e.target.value)} placeholder="— keep —" className={inputCls} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelCls} htmlFor="e-corner">CORNER PLOT</label><select id="e-corner" value={fCorner} onChange={e => setFCorner(e.target.value)} className={inputCls}><option value="">— keep —</option><option value="true">Yes</option><option value="false">No</option></select></div>
              <div><label className={labelCls} htmlFor="e-rec">RECOMMENDED GLOW</label><select id="e-rec" value={fRec} onChange={e => setFRec(e.target.value)} className={inputCls}><option value="">— keep —</option><option value="true">Yes</option><option value="false">No</option></select></div>
            </div>
            <div><label className={labelCls} htmlFor="e-price">PRICE (₹, 0 = hide)</label><input id="e-price" inputMode="numeric" value={fPrice} onChange={e => setFPrice(e.target.value)} placeholder="— keep —" className={inputCls} /></div>
            <div><label className={labelCls} htmlFor="e-surname">BOOKED OWNER SURNAME (for neighbours)</label><input id="e-surname" value={fSurname} onChange={e => setFSurname(e.target.value)} placeholder="— keep —" className={inputCls} /></div>
          </div>
          <PrimaryButton onClick={save} disabled={busy || !selected.size} className="mt-4">{busy ? <><Spinner className="mr-2 h-4 w-4 border-white/40 border-t-white" /> Saving…</> : <><Save size={16} strokeWidth={1.5} className="mr-2" /> Save {selected.size ? `to ${selected.size} plot${selected.size > 1 ? 's' : ''}` : ''}</>}</PrimaryButton>
          <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted"><Check size={13} className="mt-0.5 shrink-0" /> Saved changes apply to the live masterplan, panels and plot pages on this server. For permanent multi-device storage configure persistent server storage (<code>PLOT_DATA_FILE</code>) before production.</p>
        </section>
      </div>
    </main>
  );
}
