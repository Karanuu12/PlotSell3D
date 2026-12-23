import React from 'react';
import { X } from 'lucide-react';

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <span role="status" aria-label="Loading" className={`inline-block shrink-0 animate-spin rounded-full border-2 border-hairline border-t-charcoal ${className}`} />;
}
export function WhatsAppBadge({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ${className}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/whatsapp-logo.png" alt="" className="h-full w-full object-cover" />
    </span>
  );
}
export function WhatsAppLink({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`flex min-h-12 items-center justify-center gap-2 rounded bg-[#1FA855] px-4 text-[15px] font-semibold text-white ${className}`}>
      <WhatsAppBadge />{children}
    </a>
  );
}
export function PrimaryButton({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="flex min-h-12 w-full items-center justify-center rounded bg-charcoal px-4 text-[15px] font-medium text-ivory disabled:cursor-not-allowed disabled:opacity-40">{children}</button>;
}
export function SecondaryButton({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="flex min-h-12 items-center justify-center rounded border border-hairline bg-transparent px-4 text-[15px] font-medium text-charcoal disabled:opacity-40">{children}</button>;
}
export function TextButton({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="min-h-11 px-2 text-[14px] font-medium text-charcoal underline underline-offset-4">{children}</button>;
}
export function IconButton({ label, children, ...p }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} aria-label={label} title={label} className="flex h-11 w-11 items-center justify-center rounded border border-hairline bg-ivory/95 text-charcoal">{children}</button>;
}
export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: React.ReactNode; tall?: boolean }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-charcoal/40" onClick={onClose} />
      <div className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg bg-ivory shadow-sheet sm:max-w-lg sm:rounded ${tall ? 'h-[92dvh] sm:h-[640px]' : ''}`}>
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <h2 className="font-display text-[22px] font-normal">{title}</h2>
          <IconButton label={`Close ${title}`} onClick={onClose}><X size={18} strokeWidth={1.5} /></IconButton>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">{children}</div>
      </div>
    </div>
  );
}
export function Chip({ active, children, onClick }: { active?: boolean; children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} aria-pressed={!!active} className={`min-h-11 rounded border px-3.5 text-[14px] ${active ? 'border-charcoal bg-charcoal text-ivory' : 'border-hairline bg-transparent text-charcoal'}`}>{children}</button>;
}
export const labelCls = 'text-[11px] font-semibold tracking-[0.14em] text-muted';
