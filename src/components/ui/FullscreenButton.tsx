'use client';
import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';

export default function FullscreenButton({ className = '' }: { className?: string }) {
  const [isFs, setIsFs] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const update = () => setIsFs(!!document.fullscreenElement);
    setSupported(!!document.fullscreenEnabled);
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  if (!supported) return null;
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* unsupported/denied (e.g. iPhone Safari) — button stays hidden there */ }
  };
  return (
    <button type="button" onClick={toggle} aria-label={isFs ? 'Exit full screen' : 'Enter full screen'} title={isFs ? 'Exit full screen' : 'Full screen'}
      className={`fixed bottom-[calc(env(safe-area-inset-bottom)+16px)] right-4 z-40 flex h-11 w-11 items-center justify-center rounded border border-hairline bg-ivory/95 text-charcoal shadow-sm ${className}`}>
      {isFs ? <Minimize size={18} strokeWidth={1.5} /> : <Maximize size={18} strokeWidth={1.5} />}
    </button>
  );
}
