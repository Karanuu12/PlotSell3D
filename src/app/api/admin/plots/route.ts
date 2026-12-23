import { NextResponse } from 'next/server';
import { z } from 'zod';
import plotsRaw from '@/data/plots.json';
import { mergedPlots, readOverrides, verifyCookie, writeOverrides, type PlotOverride } from '@/lib/serverStore';
export const dynamic = 'force-dynamic';

const Update = z.object({
  id: z.string(),
  status: z.enum(['available', 'reserved', 'sold', 'not_released', 'unknown']).optional(),
  areaSqFt: z.number().positive().max(10_000_000).nullable().optional(),
  dimensions: z.string().max(60).nullable().optional(),
  facing: z.string().max(30).nullable().optional(),
  additionalFacings: z.array(z.string().max(30)).max(4).optional(),
  roadWidthFt: z.number().min(0).max(500).nullable().optional(),
  cornerPlot: z.boolean().nullable().optional(),
  recommended: z.boolean().optional(),
  priceInr: z.number().min(0).max(1_000_000_000).nullable().optional(),
  ownerSurname: z.string().max(60).nullable().optional(),
});

export async function POST(req: Request) {
  const role = verifyCookie(req.headers.get('cookie'));
  if (!role) return NextResponse.json({ error: 'Login required.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = z.object({ updates: z.array(Update).min(1).max(200) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
  const validIds = new Set<string>((plotsRaw as any).plots.map((p: any) => p.id));
  const ov = readOverrides();
  for (const u of parsed.data.updates) {
    if (!validIds.has(u.id)) continue;
    const { id, ...fields } = u;
    ov[id] = { ...(ov[id] ?? {}), ...fields } as PlotOverride;
    // Keep a null surname empty-string clean
    if (ov[id].ownerSurname === '') ov[id].ownerSurname = null;
  }
  try { writeOverrides(ov); } catch (e) {
    return NextResponse.json({ error: 'Could not save on this server (persistent storage not configured). ' + String(e) }, { status: 503 });
  }
  return NextResponse.json({ ok: true, plots: mergedPlots((plotsRaw as any).plots) }, { headers: { 'Cache-Control': 'no-store' } });
}
