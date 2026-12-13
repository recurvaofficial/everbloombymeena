'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BOUQUETS } from '@/data/content';
import { drawBotanicalPetal, drawCurlyChenille } from '@/lib/petalSprites';
import { useSceneStore } from '@/store/useSceneStore';
import type { GpuProfile } from '@/lib/gpuTier';

/**
 * 2x2 sprite atlas (flipY = false so canvas top-left corresponds directly to UV (0..0.5, 0..0.5)):
 *   tile 0: Tapered lily petal
 *   tile 1: Ruffled blossom petal
 *   tile 2: Cupped tulip petal
 *   tile 3: Curly chenille pipe-cleaner tendril
 */
function createFloralAtlas(): THREE.CanvasTexture {
  const size = 256;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  drawBotanicalPetal(ctx, half * 0.5, half * 0.5, half * 0.42, 0);
  drawBotanicalPetal(ctx, half * 1.5, half * 0.5, half * 0.42, 1);
  drawBotanicalPetal(ctx, half * 0.5, half * 1.5, half * 0.42, 2);
  drawCurlyChenille(ctx, half * 1.5, half * 1.5, half * 0.82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sparse, quiet ambient petals during hold (stays restrained so headlines stay clean).
 */
function AmbientPetals({
  count,
  atlasTex,
}: {
  count: number;
  atlasTex: THREE.CanvasTexture;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seeds = useMemo(() => {
    const arr = new Float32Array(count * 7);
    const tileIndex = new Float32Array(count);
    const depthOpacity = new Float32Array(count);
    const frac = (n: number) => n - Math.floor(n);

    for (let i = 0; i < count; i++) {
      const s = i * 1.6180339 + 0.41;
      const z = frac(Math.sin(s * 39.425) * 19384.12) * 6.8 - 4.2;
      const isForeground = z > 0.6;

      arr[i * 7 + 0] = (frac(Math.sin(s * 12.9898) * 43758.5453) - 0.5) * 17;
      arr[i * 7 + 1] = (frac(Math.sin(s * 78.233) * 23421.631) - 0.5) * 9.0;
      arr[i * 7 + 2] = z;
      arr[i * 7 + 3] = isForeground
        ? 0.16 + frac(Math.sin(s * 91.11) * 5123.4) * 0.08
        : 0.075 + frac(Math.sin(s * 91.11) * 5123.4) * 0.045;
      arr[i * 7 + 4] = 0.1 + frac(Math.sin(s * 17.7) * 9182.3) * 0.16;
      arr[i * 7 + 5] = frac(Math.sin(s * 53.3) * 7712.9) * Math.PI * 2;
      arr[i * 7 + 6] = Math.floor(frac(Math.sin(s * 61.9) * 3312.7) * 5);

      tileIndex[i] = i % 3;
      depthOpacity[i] = isForeground ? 0.18 : 0.34;
    }
    return { arr, tileIndex, depthOpacity };
  }, [count]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(seeds.tileIndex, 1));
    geo.setAttribute('aDepthAlpha', new THREE.InstancedBufferAttribute(seeds.depthOpacity, 1));
    return geo;
  }, [seeds]);

  const shaderConfig = useMemo(
    () => ({
      uniforms: {
        uAtlas: { value: atlasTex },
        uGlobalAlpha: { value: 1.0 },
      },
      vertexShader: `
        attribute float aTile;
        attribute float aDepthAlpha;
        varying vec2 vAtlasUv;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 tileOffset = vec2(mod(aTile, 2.0) * 0.5, floor(aTile / 2.0) * 0.5);
          vAtlasUv = tileOffset + uv * 0.5;
          #ifdef USE_INSTANCING_COLOR
            vColor = instanceColor;
          #else
            vColor = vec3(1.0);
          #endif
          vAlpha = aDepthAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uGlobalAlpha;
        varying vec2 vAtlasUv;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec4 tex = texture2D(uAtlas, vAtlasUv);
          float alpha = tex.a * vAlpha * uGlobalAlpha;
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(vColor * tex.rgb, alpha);
        }
      `,
    }),
    [atlasTex]
  );

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const nextColor = useMemo(() => new THREE.Color(), []);
  const lastBucketRef = useRef(-1);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat) return;

    const { chapterFloat, loaderDone, verticalFade } = useSceneStore.getState();

    const idxA = Math.max(0, Math.min(BOUQUETS.length - 1, Math.floor(chapterFloat)));
    const idxB = Math.min(BOUQUETS.length - 1, idxA + 1);
    const mixAmt = Math.max(0, Math.min(1, chapterFloat - idxA));

    const bucket = Math.round(chapterFloat * 20);
    if (bucket !== lastBucketRef.current) {
      lastBucketRef.current = bucket;
      const pA = BOUQUETS[idxA].palette.particleColors;
      const pB = BOUQUETS[idxB].palette.particleColors;
      for (let i = 0; i < count; i++) {
        const slot = seeds.arr[i * 7 + 6];
        tmpColor.set(pA[slot % pA.length]);
        nextColor.set(pB[slot % pB.length]);
        tmpColor.lerp(nextColor, mixAmt);
        mesh.setColorAt(i, tmpColor);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    mat.uniforms.uGlobalAlpha.value = loaderDone ? Math.max(0, 1 - verticalFade) : 0;

    const t = state.clock.elapsedTime;
    const panShift = chapterFloat * 1.8;

    for (let i = 0; i < count; i++) {
      const idx = i * 7;
      const baseX = seeds.arr[idx + 0];
      const baseY = seeds.arr[idx + 1];
      const baseZ = seeds.arr[idx + 2];
      const baseScale = seeds.arr[idx + 3];
      const speed = seeds.arr[idx + 4];
      const phase = seeds.arr[idx + 5];

      const x = ((baseX - t * speed * 0.22 - panShift + 8.5) % 17 + 17) % 17 - 8.5;
      const y = baseY + Math.sin(t * speed * 0.5 + phase) * 0.42;
      const z = baseZ + Math.cos(t * 0.25 + phase) * 0.25;

      dummy.position.set(x, y, z);
      dummy.rotation.set(t * speed * 0.35 + phase, t * speed * 0.25 + phase, phase);
      dummy.scale.set(baseScale, baseScale * 1.15, baseScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, count]} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        uniforms={shaderConfig.uniforms}
        vertexShader={shaderConfig.vertexShader}
        fragmentShader={shaderConfig.fragmentShader}
      />
    </instancedMesh>
  );
}

/**
 * Mid-transition petal & chenille corridor connecting outgoing bouquet -> incoming bouquet:
 * - Concentrated along a loose curved corridor between the two bouquets (highest density in the middle,
 *   tapering at both ends, clear of top nav & bottom floral progress line).
 * - Colored strictly in the INCOMING bouquet's palette + chenille stem tendrils.
 * - Fastest middle-corridor pieces stretch slightly along their travel direction for subtle motion streak.
 * - Fades completely to 0 once the incoming bouquet settles into hold.
 */
function TransitionCorridor({
  count,
  atlasTex,
}: {
  count: number;
  atlasTex: THREE.CanvasTexture;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { viewport } = useThree();

  const pieces = useMemo(() => {
    const tileIndex = new Float32Array(count);
    const depthOpacity = new Float32Array(count);
    const frac = (n: number) => n - Math.floor(n);

    const data: Array<{
      uBase: number; // 0..1 along corridor, biased toward center 0.5
      scatterY: number;
      z: number;
      scale: number;
      wavePhase: number;
      spinSpeed: number;
      isTendril: boolean;
      colorSlot: number;
      centerDensity: number;
    }> = [];

    for (let i = 0; i < count; i++) {
      const s = i * 2.137 + 0.19;
      const isTendril = i % 4 === 3;
      const isForeground = i % 6 === 0;
      const z = isForeground ? 1.45 : -0.6 + (i % 4) * 0.45;

      // Concentrate distribution around middle u = 0.5 using averaged samples (triangular/bell)
      const r1 = frac(Math.sin(s * 14.31) * 4312.7);
      const r2 = frac(Math.sin(s * 31.77) * 9812.3);
      const uBase = 0.12 + ((r1 + r2) * 0.5) * 0.76; // clustered around 0.5
      const centerDist = Math.abs(uBase - 0.5) * 2; // 0 in middle, 1 at ends
      const centerDensity = Math.exp(-centerDist * centerDist * 1.9);

      tileIndex[i] = isTendril ? 3 : i % 3;
      depthOpacity[i] = isForeground ? 0.34 : 0.78;

      data.push({
        uBase,
        // Keep vertical scatter comfortably inside [-1.35, +1.35] (clear of nav & bottom progress)
        scatterY: (frac(Math.sin(s * 73.19) * 1923.4) - 0.5) * (1.2 + centerDensity * 0.9),
        z,
        scale: isTendril
          ? 0.34 + (i % 3) * 0.06
          : isForeground
          ? 0.25 + (i % 2) * 0.05
          : 0.14 + (i % 4) * 0.032,
        wavePhase: frac(Math.sin(s * 41.9) * 5412.8) * Math.PI * 2,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5),
        isTendril,
        colorSlot: i % 5,
        centerDensity,
      });
    }

    return { tileIndex, depthOpacity, data };
  }, [count]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1);
    if (count > 0) {
      geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(pieces.tileIndex, 1));
      geo.setAttribute('aDepthAlpha', new THREE.InstancedBufferAttribute(pieces.depthOpacity, 1));
    }
    return geo;
  }, [count, pieces]);

  const shaderConfig = useMemo(
    () => ({
      uniforms: {
        uAtlas: { value: atlasTex },
        uEnvelope: { value: 0.0 },
      },
      vertexShader: `
        attribute float aTile;
        attribute float aDepthAlpha;
        varying vec2 vAtlasUv;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 tileOffset = vec2(mod(aTile, 2.0) * 0.5, floor(aTile / 2.0) * 0.5);
          vAtlasUv = tileOffset + uv * 0.5;
          #ifdef USE_INSTANCING_COLOR
            vColor = instanceColor;
          #else
            vColor = vec3(1.0);
          #endif
          vAlpha = aDepthAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uEnvelope;
        varying vec2 vAtlasUv;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec4 tex = texture2D(uAtlas, vAtlasUv);
          float alpha = tex.a * vAlpha * uEnvelope;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(vColor * tex.rgb, alpha);
        }
      `,
    }),
    [atlasTex]
  );

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const lastIncomingRef = useRef(-1);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat || count <= 0) return;

    const { chapterFloat, scrollDirection, loaderDone, verticalFade, shakeBurst } =
      useSceneStore.getState();

    const baseIdx = Math.max(0, Math.min(BOUQUETS.length - 1, Math.floor(chapterFloat)));
    const nextIdx = Math.min(BOUQUETS.length - 1, baseIdx + 1);
    const frac = chapterFloat - baseIdx;

    const incomingIdx = scrollDirection >= 0 ? nextIdx : baseIdx;

    // Active strictly during mid-transition (0.06..0.94); fades to 0 once held
    const rawBell =
      frac > 0.06 && frac < 0.94 ? Math.sin(((frac - 0.06) / 0.88) * Math.PI) : 0;
    const envelope =
      !loaderDone || verticalFade > 0.3
        ? 0
        : Math.pow(Math.max(0, rawBell), 1.1) * (1 - verticalFade * 3);

    if (envelope < 0.015) {
      mat.uniforms.uEnvelope.value = 0;
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    mat.uniforms.uEnvelope.value = THREE.MathUtils.clamp(envelope, 0, 1);

    // Strictly incoming bouquet palette + chenille green tendril
    if (incomingIdx !== lastIncomingRef.current) {
      lastIncomingRef.current = incomingIdx;
      const incomingPalette = BOUQUETS[incomingIdx].palette.particleColors;
      for (let i = 0; i < count; i++) {
        const p = pieces.data[i];
        if (p.isTendril) {
          tmpColor.set(incomingIdx === 6 ? '#8B909E' : '#58783D');
        } else {
          tmpColor.set(incomingPalette[p.colorSlot % incomingPalette.length]);
        }
        mesh.setColorAt(i, tmpColor);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // Corridor endpoints match outgoing bouquet (left) -> incoming bouquet (right)
    const halfSpan = Math.min(5.2, viewport.width * 0.43);
    const outX = -frac * halfSpan * 1.9;
    const inX = (1 - frac) * halfSpan * 1.9;
    const leftAnchor = Math.max(-halfSpan * 0.95, outX);
    const rightAnchor = Math.min(halfSpan * 0.95, inX);

    const t = state.clock.elapsedTime + shakeBurst * 0.08;
    const flowPhase = scrollDirection >= 0 ? 1 - frac : frac;

    for (let i = 0; i < count; i++) {
      const p = pieces.data[i];

      // Position along the curved corridor connecting outgoing & incoming bouquets
      const u = THREE.MathUtils.clamp(
        p.uBase + (flowPhase - 0.5) * 0.24 * (scrollDirection >= 0 ? 1 : -1),
        0.04,
        0.96
      );
      const x = THREE.MathUtils.lerp(leftAnchor, rightAnchor, u);

      // Gentle S-curve bridge + natural wobble around the path
      const pathCurveY = Math.sin(u * Math.PI * 1.6 + p.wavePhase * 0.4) * 0.42;
      const y = THREE.MathUtils.clamp(
        pathCurveY + p.scatterY + Math.sin(t * 1.8 + p.wavePhase) * 0.1,
        -1.75,
        1.75
      );

      // Taper scale at corridor ends, swell slightly in center, and stretch along travel direction
      const taper = 0.48 + p.centerDensity * 0.62;
      const motionStretch = 1 + p.centerDensity * envelope * 0.46;
      const baseS = p.scale * taper;

      dummy.position.set(x, y, p.z);
      dummy.rotation.set(
        Math.sin(t * 0.9 + p.wavePhase) * 0.22,
        Math.cos(t * 0.8 + p.wavePhase) * 0.26,
        (p.isTendril ? 0.15 : 0.35) * Math.sin(u * Math.PI) + frac * p.spinSpeed * 0.5
      );
      dummy.scale.set(
        baseS * motionStretch,
        p.isTendril ? baseS * 0.72 : baseS * 1.1,
        baseS
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count <= 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, count]} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        uniforms={shaderConfig.uniforms}
        vertexShader={shaderConfig.vertexShader}
        fragmentShader={shaderConfig.fragmentShader}
      />
    </instancedMesh>
  );
}

export default function BouquetScene({ profile }: { profile: GpuProfile }) {
  const atlasTex = useMemo(() => createFloralAtlas(), []);

  useEffect(() => {
    return () => {
      atlasTex.dispose();
    };
  }, [atlasTex]);

  return (
    <Canvas
      dpr={profile.dpr}
      camera={{ position: [0, 0, 7.5], fov: 45, near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: profile.tier !== 'low', powerPreference: 'high-performance' }}
      style={{ pointerEvents: 'none' }}
    >
      <AmbientPetals count={profile.ambientPetalCount} atlasTex={atlasTex} />
      <TransitionCorridor count={profile.transitionAccentCount} atlasTex={atlasTex} />
    </Canvas>
  );
}
