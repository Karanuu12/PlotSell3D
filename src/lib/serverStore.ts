// Server-only: override persistence + admin auth. NOT imported by client components.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import type { PlotOverride } from '@/lib/serverStoreTypes';
export type { PlotOverride };
export type Role = 'admin' | 'executive';

const storePath = () =>
  process.env.PLOT_DATA_FILE ||
  (process.env.VERCEL ? '/tmp/plots-overrides.json' : path.join(process.cwd(), 'data-overrides.json'));

export function readOverrides(): Record<string, PlotOverride> {
  try { return JSON.parse(fs.readFileSync(storePath(), 'utf8')); } catch { return {}; }
}
export function writeOverrides(map: Record<string, PlotOverride>) {
  fs.mkdirSync(path.dirname(storePath()), { recursive: true });
  fs.writeFileSync(storePath(), JSON.stringify(map, null, 1));
}
export function mergedPlots<T extends { id: string }>(base: T[]): T[] {
  const ov = readOverrides();
  return base.map(p => {
    const o = ov[p.id]; if (!o) return p;
    return { ...p, ...o } as T;
  });
}

const SECRET = () => process.env.ADMIN_SECRET || 'dev-change-me-set-ADMIN_SECRET-env';
export const sign = (role: Role) => `${role}.${crypto.createHmac('sha256', SECRET()).update(role).digest('hex')}`;
export function verifyCookie(cookieHeader: string | null): Role | null {
  const m = /(?:^|;\s*)ps_admin=([^;]+)/.exec(cookieHeader || '');
  if (!m) return null;
  const [role, sig] = decodeURIComponent(m[1]).split('.');
  if (role !== 'admin' && role !== 'executive') return null;
  const expected = crypto.createHmac('sha256', SECRET()).update(role).digest('hex');
  const ok = sig && sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  return ok ? (role as Role) : null;
}
export function checkCredentials(username: string, password: string): Role | null {
  const u = username.trim().toLowerCase();
  const admins: Record<string, string> = {
    admin: process.env.ADMIN_PASSWORD || 'admin123',
    executive: process.env.EXECUTIVE_PASSWORD || 'executive123',
  };
  if (admins[u] && admins[u] === password) return u as Role;
  return null;
}
