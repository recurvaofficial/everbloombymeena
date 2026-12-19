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
 * Renders a truly transparent AVIF/WebP bouquet cutout using 640w / 960w / 1280w srcset.
 * Shows the 24px blur placeholder only while loading, then removes it completely.
 */
function BouquetPictureInner({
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
    `${entry.avif['768']} 768w`,
    `${entry.avif['1280']} 1280w`,
  ].join(', ');

  const webpSrcSet = [
    `${entry.webp['480']} 480w`,
    `${entry.webp['768']} 768w`,
    `${entry.webp['1280']} 1280w`,
  ].join(', ');

  return (
    <picture className={className}>
      <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      <img
        ref={imgRef}
        src={entry.webp['768']}
        alt={alt}
        width={entry.width}
        height={entry.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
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

export const BouquetPicture = React.memo(BouquetPictureInner);
