import { NextResponse } from 'next/server';
import { z } from 'zod';

// In-memory rate limit (single-instance). Replace with token-bucket/Redis in production.
const hits = new Map<string, number[]>();
const rateOk = (ip: string) => {
  const now = Date.now(); const arr = (hits.get(ip) ?? []).filter(t => now - t < 60_000);
  if (arr.length >= 5) return false;
  arr.push(now); hits.set(ip, arr); return true;
};
const Schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,19}$/, 'Enter a valid phone number'),
  preferredDate: z.string().max(20).optional(),
  preferredTime: z.string().max(40).optional(),
  message: z.string().max(1000).optional(),
  plotId: z.string().nullable().optional(),
});
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!rateOk(ip)) return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 });
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please check the highlighted fields and try again.' }, { status: 400 });
  const webhook = process.env.ENQUIRY_WEBHOOK_URL;
  if (!webhook) return NextResponse.json({ error: 'Enquiry delivery is not configured yet (ENQUIRY_WEBHOOK_URL). Please use WhatsApp or contact the developer directly.' }, { status: 503 });
  try {
    const r = await fetch(webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...parsed.data, receivedAt: new Date().toISOString() }) });
    if (!r.ok) throw new Error('downstream');
    return NextResponse.json({ ok: true, reference: `ENQ-${Date.now().toString(36).toUpperCase()}` });
  } catch { return NextResponse.json({ error: 'Could not deliver your enquiry right now. Please try again or use WhatsApp.' }, { status: 502 }); }
}
