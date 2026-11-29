import { create } from 'zustand';

export type PerfTier = 'high' | 'medium' | 'low';

interface ExperienceStore {
  activeChapter: number;
  setActiveChapter: (chapter: number) => void;
  loaded: boolean;
  setLoaded: (loaded: boolean) => void;
  perf: PerfTier;
  setPerf: (perf: PerfTier) => void;
  activeHotspot: string | null;
  setActiveHotspot: (hotspot: string | null) => void;
  showFps: boolean;
  toggleFps: () => void;
  frameColor: string;
  setFrameColor: (color: string) => void;
  detailVariant: 'city' | 'mountain' | 'electric';
  setDetailVariant: (variant: 'city' | 'mountain' | 'electric') => void;
  detailColor: string;
  setDetailColor: (color: string) => void;
}

/** Discrete UI state only. Per-frame state lives in scrollState.ts. */
export const useExperienceStore = create<ExperienceStore>((set) => ({
  activeChapter: 0,
  setActiveChapter: (activeChapter) => set((state) => (state.activeChapter === activeChapter ? state : { activeChapter })),
  loaded: false,
  setLoaded: (loaded) => set({ loaded }),
  perf: 'high',
  setPerf: (perf) => set((state) => (state.perf === perf ? state : { perf })),
  activeHotspot: null,
  setActiveHotspot: (activeHotspot) =>
    set((state) => (state.activeHotspot === activeHotspot ? state : { activeHotspot })),
  showFps: false,
  toggleFps: () => set((state) => ({ showFps: !state.showFps })),
  frameColor: '#7DD3FC',
  setFrameColor: (frameColor) => set({ frameColor }),
  detailVariant: 'city',
  setDetailVariant: (detailVariant) =>
    set((state) => (state.detailVariant === detailVariant ? state : { detailVariant })),
  detailColor: '#38BDF8',
  setDetailColor: (detailColor) => set({ detailColor }),
}));
