import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkCredentials, sign } from '@/lib/serverStore';

const attempts = new Map<string, number[]>();
const rateOk = (ip: string) => {
  const now = Date.now(); const arr = (attempts.get(ip) ?? []).filter(t => now - t < 60_000);
  if (arr.length >= 8) return false;
  arr.push(now); attempts.set(ip, arr); return true;
};

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!rateOk(ip)) return NextResponse.json({ error: 'Too many attempts. Try again shortly.' }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = z.object({ username: z.string().min(1).max(40), password: z.string().min(1).max(120) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Enter username and password.' }, { status: 400 });
  const role = checkCredentials(parsed.data.username, parsed.data.password);
  if (!role) return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set('ps_admin', sign(role), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 8 * 3600, secure: process.env.NODE_ENV === 'production' });
  return res;
}
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('ps_admin', '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
