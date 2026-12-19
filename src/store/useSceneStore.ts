'use client';

import { create } from 'zustand';
import { BOUQUETS } from '@/data/content';

export type OrderTarget =
  | { kind: 'bouquet'; bouquetId: string }
  | { kind: 'custom' }
  | null;

interface SceneState {
  loaderOpening: boolean;
  loaderDone: boolean;
  activeChapterIndex: number;
  inVerticalSection: boolean;
  orderTarget: OrderTarget;

  setLoaderOpening: (opening: boolean) => void;
  setLoaderDone: (done: boolean) => void;
  setActiveChapterIndex: (index: number) => void;
  setInVerticalSection: (inVertical: boolean) => void;
  openBouquetOrder: (bouquetId: string) => void;
  openCustomOrder: () => void;
  closeOrderDrawer: () => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  loaderOpening: false,
  loaderDone: false,
  activeChapterIndex: 0,
  inVerticalSection: false,
  orderTarget: null,

  setLoaderOpening: (loaderOpening) => set({ loaderOpening }),
  setLoaderDone: (loaderDone) => set({ loaderDone, loaderOpening: false }),
  setActiveChapterIndex: (index) =>
    set({
      activeChapterIndex: Math.max(0, Math.min(BOUQUETS.length - 1, index)),
    }),
  setInVerticalSection: (inVerticalSection) => set({ inVerticalSection }),
  openBouquetOrder: (bouquetId) =>
    set({ orderTarget: { kind: 'bouquet', bouquetId } }),
  openCustomOrder: () => set({ orderTarget: { kind: 'custom' } }),
  closeOrderDrawer: () => set({ orderTarget: null }),
}));
