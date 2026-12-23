import { Spinner } from '@/components/ui/ui';

export default function PageSkeleton({ variant = 'plot' }: { variant?: 'plot' | 'map' | 'simple' }) {
  if (variant === 'simple') {
    return (
      <main className="mx-auto max-w-md px-5 py-12" aria-busy="true">
        <div className="h-8 animate-pulse rounded bg-ivory-2" />
        <div className="mt-4 h-12 animate-pulse rounded bg-ivory-2" />
        <div className="mt-3 h-12 animate-pulse rounded bg-ivory-2" />
        <p className="mt-6 flex items-center gap-2 text-sm text-muted"><Spinner /> Loading…</p>
      </main>
    );
  }
  if (variant === 'map') {
    return (
      <main className="relative h-[100dvh] overflow-hidden bg-ivory-2" aria-busy="true">
        <div className="absolute inset-0 animate-pulse bg-ivory-2" />
        <p className="absolute inset-0 grid place-items-center"><span className="flex items-center gap-2 text-sm text-muted"><Spinner /> Loading masterplan…</span></p>
      </main>
    );
  }
  return (
    <main className="flex h-[100dvh] flex-col bg-ivory lg:flex-row" aria-busy="true">
      <div className="relative min-h-0 flex-1 animate-pulse bg-ivory-2">
        <p className="absolute inset-0 grid place-items-center"><span className="flex items-center gap-2 text-sm text-muted"><Spinner /> Loading photos…</span></p>
      </div>
      <div className="shrink-0 px-5 py-4 lg:w-[35%] lg:max-w-[440px]">
        <div className="h-6 w-24 animate-pulse rounded bg-ivory-2" />
        <div className="mt-3 h-10 w-40 animate-pulse rounded bg-ivory-2" />
        <div className="mt-3 h-12 animate-pulse rounded bg-ivory-2" />
        <div className="mt-3 h-24 animate-pulse rounded bg-ivory-2" />
      </div>
    </main>
  );
}
