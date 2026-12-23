import { NextResponse } from 'next/server';
import plotsRaw from '@/data/plots.json';
import { mergedPlots } from '@/lib/serverStore';
export const dynamic = 'force-dynamic';
// Public: merged plot data (static PDF data + any admin overrides saved on this server).
export async function GET() {
  const plots = mergedPlots((plotsRaw as any).plots);
  return NextResponse.json({ plots }, { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' } });
}
