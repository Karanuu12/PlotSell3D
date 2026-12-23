import { NextResponse } from 'next/server';
import plotsRaw from '@/data/plots.json';
import { mergedPlots, verifyCookie, writeOverrides } from '@/lib/serverStore';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const role = verifyCookie(req.headers.get('cookie'));
  if (!role) return NextResponse.json({ error: 'Login required.' }, { status: 401 });
  if (role !== 'admin') return NextResponse.json({ error: 'Only Admin can reset demo data.' }, { status: 403 });
  writeOverrides({});
  return NextResponse.json({ ok: true, plots: mergedPlots((plotsRaw as any).plots) }, { headers: { 'Cache-Control': 'no-store' } });
}
