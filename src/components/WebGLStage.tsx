'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { detectGpuProfile, type GpuProfile } from '@/lib/gpuTier';

const BouquetScene = dynamic(() => import('./webgl/BouquetScene'), {
  ssr: false,
  loading: () => null,
});

export function WebGLStage() {
  const [profile, setProfile] = useState<GpuProfile | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Defer WebGL mount until after first paint so LCP is never blocked
    const id = requestAnimationFrame(() => {
      setProfile(detectGpuProfile());
      setMounted(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  if (!mounted || !profile || profile.reducedMotion) return null;

  return (
    <div
      className="fixed inset-0 z-[6] pointer-events-none"
      aria-hidden="true"
    >
      <BouquetScene profile={profile} />
    </div>
  );
}
