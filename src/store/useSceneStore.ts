'use client';

import { create } from 'zustand';
import { BOUQUETS } from '@/data/content';

export type OrderTarget =
  | { kind: 'bouquet'; bouquetId: string }
  | { kind: 'custom' }
  | null;

interface SceneState {
  // Loader lifecycle
  loaderDone: boolean;
  loaderProgress: number; // 0..1

  // Scroll & chapter progress
  activeChapterIndex: number; // 0..6
  scrollProgress: number; // 0..1 across entire page
  chapterFloat: number; // 0..6 continuous smoothed float for 7 bouquet chapters
  verticalFade: number; // 0..1 as user scrolls vertically into Atelier / Finale
  scrollDirection: 1 | -1;
  scrollVelocity: number;
  isHorizontalMode: boolean;

  // Interactive shake impulse per bouquet
  shakeBurst: number;
  shakeOrigin: { x: number; y: number };

  // Custom cursor hover state
  cursorMode: 'default' | 'bouquet' | 'interactive';

  // Order drawer state
  orderTarget: OrderTarget;

  // Actions
  setLoaderDone: (done: boolean) => void;
  setLoaderProgress: (p: number) => void;
  setScrollMetrics: (metrics: {
    scrollProgress: number;
    chapterFloat: number;
    activeChapterIndex: number;
    verticalFade: number;
    scrollDirection: 1 | -1;
    scrollVelocity: number;
    isHorizontalMode: boolean;
  }) => void;
  triggerShake: (x?: number, y?: number) => void;
  setCursorMode: (mode: 'default' | 'bouquet' | 'interactive') => void;
  openBouquetOrder: (bouquetId: string) => void;
  openCustomOrder: () => void;
  closeOrderDrawer: () => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  loaderDone: false,
  loaderProgress: 0,

  activeChapterIndex: 0,
  scrollProgress: 0,
  chapterFloat: 0,
  verticalFade: 0,
  scrollDirection: 1,
  scrollVelocity: 0,
  isHorizontalMode: true,

  shakeBurst: 0,
  shakeOrigin: { x: 0, y: 0 },

  cursorMode: 'default',
  orderTarget: null,

  setLoaderDone: (loaderDone) => set({ loaderDone }),
  setLoaderProgress: (loaderProgress) => set({ loaderProgress }),
  setScrollMetrics: (metrics) =>
    set({
      scrollProgress: metrics.scrollProgress,
      chapterFloat: metrics.chapterFloat,
      activeChapterIndex: Math.max(
        0,
        Math.min(BOUQUETS.length - 1, metrics.activeChapterIndex)
      ),
      verticalFade: metrics.verticalFade,
      scrollDirection: metrics.scrollDirection,
      scrollVelocity: metrics.scrollVelocity,
      isHorizontalMode: metrics.isHorizontalMode,
    }),
  triggerShake: (x = 0, y = 0) =>
    set((s) => ({ shakeBurst: s.shakeBurst + 1, shakeOrigin: { x, y } })),
  setCursorMode: (cursorMode) => set({ cursorMode }),
  openBouquetOrder: (bouquetId) =>
    set({ orderTarget: { kind: 'bouquet', bouquetId } }),
  openCustomOrder: () => set({ orderTarget: { kind: 'custom' } }),
  closeOrderDrawer: () => set({ orderTarget: null }),
}));
