import { create } from 'zustand';

export type Sheet = null | 'menu' | 'filters' | 'finder' | 'shortlist' | 'compare' | 'plots' | 'enquiry' | 'gallery' | 'info';

interface State {
  hoveredId: string | null; touchId: string | null; focusedId: string | null; selectedId: string | null;
  sheet: Sheet; shortlist: string[]; compare: string[];
  filterIds: string[] | null; recommendedIds: { id: string; tier: number; reasons: string[] }[];
  showRecommended: boolean; recOnly: boolean;
  finderPrefs: Record<string, unknown>;
  setHovered: (id: string | null) => void; setTouch: (id: string | null) => void; setFocused: (id: string | null) => void;
  select: (id: string | null) => void; setSheet: (s: Sheet) => void;
  toggleShortlist: (id: string) => void; toggleCompare: (id: string) => void;
  setFilterIds: (ids: string[] | null) => void; setRecommended: (r: State['recommendedIds']) => void;
  setShowRecommended: (v: boolean) => void; setRecOnly: (v: boolean) => void;
}
const loadList = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const saveList = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const useStore = create<State>((set, get) => ({
  hoveredId: null, touchId: null, focusedId: null, selectedId: null, sheet: null,
  shortlist: [], compare: [], filterIds: null, recommendedIds: [], finderPrefs: {}, showRecommended: true, recOnly: false,
  setHovered: (id) => { if (get().hoveredId !== id) set({ hoveredId: id }); },
  setTouch: (id) => { if (get().touchId !== id) set({ touchId: id }); },
  setFocused: (id) => { if (get().focusedId !== id) set({ focusedId: id }); },
  select: (id) => set({ selectedId: id }),
  setSheet: (sheet) => set({ sheet }),
  toggleShortlist: (id) => { const s = get().shortlist.includes(id) ? get().shortlist.filter(x => x !== id) : [...get().shortlist, id]; saveList('plotsell-shortlist', s); set({ shortlist: s }); },
  toggleCompare: (id) => { const c = get().compare; const next = c.includes(id) ? c.filter(x => x !== id) : (c.length >= 4 ? c : [...c, id]); saveList('plotsell-compare', next); set({ compare: next }); },
  setFilterIds: (filterIds) => set({ filterIds }),
  setRecommended: (recommendedIds) => set({ recommendedIds }),
  setShowRecommended: (showRecommended) => set({ showRecommended }),
  setRecOnly: (recOnly) => set({ recOnly }),
}));
export function hydrateLists() {
  const s = loadList('plotsell-shortlist'), c = loadList('plotsell-compare');
  useStore.setState({ shortlist: s, compare: c });
}
