'use client';

import React, { useEffect, useRef, useState } from 'react';
import manifest from '@/data/image-manifest.json';

type BouquetId = keyof typeof manifest;

interface BouquetPictureProps {
  bouquetId: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  draggable?: boolean;
}

/**
 * Renders a truly transparent AVIF/WebP bouquet cutout.
 * Only displays the 24px blur placeholder while loading, then removes it completely
 * so no soft rectangular box ever appears behind the transparent bouquet.
 */
export function BouquetPicture({
  bouquetId,
  alt,
  sizes,
  priority = false,
  className = '',
  imgClassName = '',
  draggable = false,
}: BouquetPictureProps) {
  const entry = manifest[bouquetId as BouquetId];
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const id = requestAnimationFrame(() => setLoaded(true));
      return () => cancelAnimationFrame(id);
    }
  }, [bouquetId]);

  if (!entry) return null;

  const avifSrcSet = [
    `${entry.avif['480']} 480w`,
    `${entry.avif['800']} 800w`,
    `${entry.avif['1200']} 1200w`,
    `${entry.avif['1600']} 1600w`,
  ].join(', ');

  const webpSrcSet = [
    `${entry.webp['480']} 480w`,
    `${entry.webp['800']} 800w`,
    `${entry.webp['1200']} 1200w`,
    `${entry.webp['1600']} 1600w`,
  ].join(', ');

  return (
    <picture className={className}>
      <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      <img
        ref={imgRef}
        src={entry.webp['800']}
        alt={alt}
        width={entry.width}
        height={entry.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={draggable}
        onLoad={() => setLoaded(true)}
        style={
          loaded
            ? undefined
            : {
                backgroundImage: `url("${entry.blurDataURL}")`,
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }
        }
        className={imgClassName}
      />
    </picture>
  );
}
