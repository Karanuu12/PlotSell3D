import { NextResponse } from 'next/server';
import { verifyCookie } from '@/lib/serverStore';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  return NextResponse.json({ role: verifyCookie(req.headers.get('cookie')) });
}
